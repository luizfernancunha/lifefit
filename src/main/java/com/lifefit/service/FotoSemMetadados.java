package com.lifefit.service;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Set;
import java.util.zip.CRC32;

/**
 * Tira da foto de perfil o que vem escondido no arquivo e não aparece na imagem: o EXIF (que costuma trazer o lugar
 * onde a foto foi tirada, o aparelho, a data e uma miniatura da foto original, que pode mostrar o que foi cortado),
 * o XMP, o IPTC, comentários, miniaturas e o que vier depois do fim da imagem (o vídeo de uma "foto com movimento",
 * por exemplo). As fotos de perfil ficam públicas em /uploads, então nada disso pode ir junto.
 *
 * <p>A imagem não é decodificada: os pedaços que desenham a foto são copiados como vieram e os outros ficam de fora.
 * A qualidade não muda, e uma imagem enorme (ou feita para estourar a memória) não pesa. Fica só a orientação
 * (a foto de celular tirada em pé), num EXIF mínimo, senão ela apareceria deitada.
 */
public final class FotoSemMetadados {

    private FotoSemMetadados() {}

    /** A foto limpa e a extensão do arquivo ("jpg" ou "png"). */
    public record Foto(byte[] bytes, String extensao) {}

    /** O arquivo não é JPG nem PNG, ou não dá para ler. A mensagem vai para quem enviou. */
    public static final class FotoInvalida extends Exception {
        public FotoInvalida(String mensagem) {
            super(mensagem);
        }
    }

    static final String NAO_EH_FOTO = "A foto precisa ser JPG ou PNG.";
    static final String ILEGIVEL = "Não foi possível ler a foto. Tente outra.";

    public static Foto limpar(byte[] arquivo) throws FotoInvalida {
        if (comeca(arquivo, 0, ASSINATURA_PNG)) return new Foto(limparPng(arquivo), "png");
        if (arquivo.length >= 3 && u8(arquivo, 0) == 0xFF && u8(arquivo, 1) == SOI && u8(arquivo, 2) == 0xFF) {
            return new Foto(limparJpeg(arquivo), "jpg");
        }
        throw new FotoInvalida(NAO_EH_FOTO);
    }

    // ----- JPEG: uma fila de marcadores (FF xx), quase todos seguidos do próprio tamanho -----

    private static final int SOI = 0xD8, EOI = 0xD9, SOS = 0xDA, APP0 = 0xE0, APP1 = 0xE1, APP2 = 0xE2, APP14 = 0xEE;
    private static final byte[] JFIF = ascii("JFIF\0");
    private static final byte[] EXIF = ascii("Exif\0\0");
    private static final byte[] ICC = ascii("ICC_PROFILE\0");
    private static final byte[] ADOBE = ascii("Adobe");

    private static byte[] limparJpeg(byte[] in) throws FotoInvalida {
        ByteArrayOutputStream jfif = new ByteArrayOutputStream();
        ByteArrayOutputStream corpo = new ByteArrayOutputStream(in.length);
        int orientacao = 1;
        boolean achouExif = false, temQuadro = false, temVarredura = false;
        int pos = 2;
        while (true) {
            // Bytes soltos antes de um marcador são ignorados (como faz o libjpeg); FF repetido é enchimento.
            while (pos < in.length && u8(in, pos) != 0xFF) pos++;
            while (pos < in.length && u8(in, pos) == 0xFF) pos++;
            if (pos >= in.length) {
                // Acabou sem o marcador de fim: se a imagem já começou, fecha aqui (o navegador mostraria assim).
                if (!temVarredura) throw new FotoInvalida(ILEGIVEL);
                break;
            }
            int marcador = u8(in, pos++);
            if (marcador == EOI) break; // o que vier depois do fim fica de fora
            if (marcador == 0x00 || marcador == 0x01 || (marcador >= 0xD0 && marcador <= 0xD7)) continue;
            if (marcador == SOI) throw new FotoInvalida(ILEGIVEL);

            if (pos + 2 > in.length) throw new FotoInvalida(ILEGIVEL);
            int tamanho = u16(in, pos, true);
            if (tamanho < 2 || pos + tamanho > in.length) throw new FotoInvalida(ILEGIVEL);
            int dados = pos + 2, fim = pos + tamanho;
            pos = fim;

            if (marcador == APP0) {
                if (jfif.size() == 0 && comeca(in, dados, fim, JFIF)) copiarJfifSemMiniatura(in, dados, fim, jfif);
            } else if (marcador == APP1) {
                // EXIF e XMP ficam de fora; do primeiro EXIF antes da imagem (o único que o navegador lê), guarda só
                // a orientação.
                if (!achouExif && !temVarredura && comeca(in, dados, fim, EXIF)) {
                    achouExif = true;
                    orientacao = orientacaoDoTiff(in, dados + EXIF.length, fim);
                }
            } else if (marcador == APP2) {
                if (comeca(in, dados, fim, ICC)) copiarSegmento(in, marcador, dados, fim, corpo); // perfil de cores
            } else if (marcador == APP14) {
                if (comeca(in, dados, fim, ADOBE)) copiarSegmento(in, marcador, dados, fim, corpo); // como ler as cores
            } else if ((marcador > APP2 && marcador <= 0xEF) || marcador == 0xFE) {
                // Outros APPn (IPTC, informações de programas) e comentários: ficam de fora.
            } else if (marcador == SOS) {
                temVarredura = true;
                copiarSegmento(in, marcador, dados, fim, corpo);
                pos = copiarVarredura(in, pos, corpo);
            } else {
                // Tabelas, quadro (SOFn) e o resto do que desenha a imagem.
                if (ehQuadro(marcador)) temQuadro = true;
                copiarSegmento(in, marcador, dados, fim, corpo);
            }
        }
        if (!temQuadro || !temVarredura) throw new FotoInvalida(ILEGIVEL);

        ByteArrayOutputStream saida = new ByteArrayOutputStream(corpo.size() + 64);
        saida.write(0xFF);
        saida.write(SOI);
        saida.writeBytes(jfif.toByteArray());
        if (orientacao != 1) escreverSegmento(saida, APP1, juntar(EXIF, tiffComOrientacao(orientacao)));
        saida.writeBytes(corpo.toByteArray());
        saida.write(0xFF);
        saida.write(EOI);
        return saida.toByteArray();
    }

    /** SOF0 a SOF15, menos os que não são quadro (DHT, JPG e DAC). */
    private static boolean ehQuadro(int marcador) {
        return marcador >= 0xC0 && marcador <= 0xCF && marcador != 0xC4 && marcador != 0xC8 && marcador != 0xCC;
    }

    /**
     * Copia os dados comprimidos depois de um SOS até o próximo marcador de verdade (FF seguido de algo que não seja
     * 00 nem RSTn) e devolve onde ele começa.
     */
    private static int copiarVarredura(byte[] in, int pos, ByteArrayOutputStream saida) {
        int inicio = pos;
        while (pos < in.length) {
            if (u8(in, pos) == 0xFF && pos + 1 < in.length) {
                int seguinte = u8(in, pos + 1);
                if (seguinte != 0x00 && (seguinte < 0xD0 || seguinte > 0xD7)) break;
                pos += 2;
            } else {
                pos++;
            }
        }
        saida.write(in, inicio, pos - inicio);
        return pos;
    }

    /**
     * O APP0 do JFIF sem a miniatura, que pode ser da foto antes de cortada: "JFIF\0", versão (2), unidade (1),
     * densidade (2 + 2), largura e altura da miniatura (1 + 1) e a miniatura.
     */
    private static void copiarJfifSemMiniatura(byte[] in, int dados, int fim, ByteArrayOutputStream saida) {
        if (fim - dados < 14) return; // curto demais: fica de fora (o JFIF é opcional)
        byte[] jfif = Arrays.copyOfRange(in, dados, dados + 14);
        jfif[12] = 0;
        jfif[13] = 0;
        escreverSegmento(saida, APP0, jfif);
    }

    private static void copiarSegmento(byte[] in, int marcador, int dados, int fim, ByteArrayOutputStream saida) {
        saida.write(0xFF);
        saida.write(marcador);
        saida.write(in, dados - 2, fim - dados + 2); // o tamanho e os dados, como vieram
    }

    private static void escreverSegmento(ByteArrayOutputStream saida, int marcador, byte[] dados) {
        int tamanho = dados.length + 2;
        saida.write(0xFF);
        saida.write(marcador);
        saida.write(tamanho >> 8);
        saida.write(tamanho & 0xFF);
        saida.writeBytes(dados);
    }

    // ----- EXIF: um TIFF pequeno; a orientação é a etiqueta 0x0112 da primeira lista -----

    /** A orientação (1 a 8) gravada no EXIF; 1 (como está) se não houver ou não der para ler. */
    static int orientacaoDoTiff(byte[] d, int inicio, int fim) {
        if (fim - inicio < 8) return 1;
        boolean grande;
        if (d[inicio] == 'M' && d[inicio + 1] == 'M') grande = true;
        else if (d[inicio] == 'I' && d[inicio + 1] == 'I') grande = false;
        else return 1;
        if (u16(d, inicio + 2, grande) != 42) return 1;
        long lista = u32(d, inicio + 4, grande);
        if (lista < 8 || lista > fim - inicio - 2) return 1;
        int p = inicio + (int) lista;
        int entradas = u16(d, p, grande);
        p += 2;
        for (int i = 0; i < entradas && p + 12 <= fim; i++, p += 12) {
            if (u16(d, p, grande) != 0x0112) continue;
            if (u16(d, p + 2, grande) != 3 || u32(d, p + 4, grande) != 1) return 1; // um SHORT
            int valor = u16(d, p + 8, grande);
            return valor >= 1 && valor <= 8 ? valor : 1;
        }
        return 1;
    }

    /** Um TIFF só com a orientação: cabeçalho, uma entrada e o fim da lista. */
    static byte[] tiffComOrientacao(int orientacao) {
        return new byte[] {
                'M', 'M', 0, 42, 0, 0, 0, 8,
                0, 1,
                0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, (byte) orientacao, 0, 0,
                0, 0, 0, 0};
    }

    // ----- PNG: assinatura e pedaços (tamanho, tipo, dados, CRC) -----

    private static final byte[] ASSINATURA_PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};

    /**
     * Pedaços que desenham a imagem (inclusive a animação do APNG) ou dizem como mostrar as cores. O resto (texto,
     * EXIF, data, pedaços próprios de cada programa) fica de fora.
     */
    private static final Set<String> PEDACOS_DA_IMAGEM = Set.of(
            "IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "sBIT", "bKGD", "pHYs",
            "cICP", "mDCV", "cLLI", "acTL", "fcTL", "fdAT");

    private static byte[] limparPng(byte[] in) throws FotoInvalida {
        ByteArrayOutputStream saida = new ByteArrayOutputStream(in.length);
        saida.writeBytes(ASSINATURA_PNG);
        int pos = ASSINATURA_PNG.length;
        int orientacao = 1;
        boolean achouExif = false, temImagem = false;
        while (true) {
            if (pos + 12 > in.length) throw new FotoInvalida(ILEGIVEL); // acabou sem o IEND
            long tamanho = u32(in, pos, true);
            if (tamanho > in.length - pos - 12) throw new FotoInvalida(ILEGIVEL);
            String tipo = tipoDoPedaco(in, pos + 4);
            boolean primeiro = pos == ASSINATURA_PNG.length;
            if (tipo == null || primeiro != tipo.equals("IHDR")) throw new FotoInvalida(ILEGIVEL);
            int dados = pos + 8, fim = dados + (int) tamanho, proximo = fim + 4;

            if (tipo.equals("eXIf")) {
                if (!achouExif && !temImagem) orientacao = orientacaoDoTiff(in, dados, fim);
                achouExif = true;
            } else if (PEDACOS_DA_IMAGEM.contains(tipo)) {
                if (tipo.equals("IDAT") && !temImagem) {
                    temImagem = true;
                    // O eXIf precisa vir antes da imagem.
                    if (orientacao != 1) escreverPedaco(saida, "eXIf", tiffComOrientacao(orientacao));
                }
                saida.write(in, pos, proximo - pos); // como veio, com o CRC
            }
            pos = proximo;
            if (tipo.equals("IEND")) break; // o que vier depois do fim fica de fora
        }
        if (!temImagem) throw new FotoInvalida(ILEGIVEL);
        return saida.toByteArray();
    }

    /** As quatro letras do tipo do pedaço; null se não forem letras. */
    private static String tipoDoPedaco(byte[] d, int p) {
        for (int i = 0; i < 4; i++) {
            int c = u8(d, p + i);
            if ((c < 'A' || c > 'Z') && (c < 'a' || c > 'z')) return null;
        }
        return new String(d, p, 4, StandardCharsets.US_ASCII);
    }

    private static void escreverPedaco(ByteArrayOutputStream saida, String tipo, byte[] dados) {
        byte[] letras = ascii(tipo);
        escreverU32(saida, dados.length);
        saida.writeBytes(letras);
        saida.writeBytes(dados);
        CRC32 crc = new CRC32();
        crc.update(letras);
        crc.update(dados);
        escreverU32(saida, crc.getValue());
    }

    // ----- Bytes -----

    private static int u8(byte[] d, int p) {
        return d[p] & 0xFF;
    }

    private static int u16(byte[] d, int p, boolean grande) {
        return grande ? (u8(d, p) << 8) | u8(d, p + 1) : u8(d, p) | (u8(d, p + 1) << 8);
    }

    private static long u32(byte[] d, int p, boolean grande) {
        return grande
                ? ((long) u8(d, p) << 24) | (u8(d, p + 1) << 16) | (u8(d, p + 2) << 8) | u8(d, p + 3)
                : u8(d, p) | (u8(d, p + 1) << 8) | (u8(d, p + 2) << 16) | ((long) u8(d, p + 3) << 24);
    }

    private static void escreverU32(ByteArrayOutputStream saida, long valor) {
        saida.write((int) (valor >>> 24) & 0xFF);
        saida.write((int) (valor >>> 16) & 0xFF);
        saida.write((int) (valor >>> 8) & 0xFF);
        saida.write((int) valor & 0xFF);
    }

    private static boolean comeca(byte[] d, int p, byte[] prefixo) {
        return comeca(d, p, d.length, prefixo);
    }

    private static boolean comeca(byte[] d, int p, int fim, byte[] prefixo) {
        if (fim - p < prefixo.length) return false;
        for (int i = 0; i < prefixo.length; i++) {
            if (d[p + i] != prefixo[i]) return false;
        }
        return true;
    }

    private static byte[] juntar(byte[] a, byte[] b) {
        byte[] junto = Arrays.copyOf(a, a.length + b.length);
        System.arraycopy(b, 0, junto, a.length, b.length);
        return junto;
    }

    private static byte[] ascii(String texto) {
        return texto.getBytes(StandardCharsets.US_ASCII);
    }
}
