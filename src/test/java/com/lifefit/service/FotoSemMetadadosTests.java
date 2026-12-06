package com.lifefit.service;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.zip.CRC32;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * A foto de perfil perde o EXIF (com o aparelho e o GPS), o XMP, o IPTC, comentários, miniaturas e o que vem depois
 * do fim, mas a imagem continua com os mesmos pixels e a orientação continua valendo.
 */
class FotoSemMetadadosTests {

    private static final String APARELHO = "Aparelho-de-Teste";

    // ---------- JPEG ----------

    @Test
    void jpegPerdeOsMetadadosEGuardaSoAOrientacao() throws Exception {
        byte[] limpo = jpegDeVerdade();

        FotoSemMetadados.Foto foto = FotoSemMetadados.limpar(jpegSujo(limpo, tiffSujo(false, 6)));

        assertEquals("jpg", foto.extensao());
        byte[] saida = foto.bytes();
        for (String escondido : List.of(APARELHO, "xmpmeta", "Photoshop", "comentario secreto", "VIDEO-DEPOIS-DO-FIM")) {
            assertFalse(contem(saida, escondido), escondido);
        }
        List<Segmento> segmentos = segmentos(saida);
        assertEquals(0xE0, segmentos.get(0).marcador()); // o JFIF primeiro
        assertEquals(0xE1, segmentos.get(1).marcador()); // depois o EXIF mínimo, só com a orientação
        assertArrayEquals(exifMinimo(6), segmentos.get(1).dados());
        assertEquals(1, segmentos.stream().filter(s -> s.marcador() == 0xE1).count());
        assertTrue(segmentos.stream().noneMatch(s -> s.marcador() == 0xED || s.marcador() == 0xFE));
        assertEquals(0xFF, saida[saida.length - 2] & 0xFF);
        assertEquals(0xD9, saida[saida.length - 1] & 0xFF);
        assertMesmaImagem(limpo, saida);
    }

    @Test
    void leAOrientacaoNasDuasOrdensDeBytes() throws Exception {
        byte[] limpo = jpegDeVerdade();
        for (boolean grande : new boolean[] {true, false}) {
            byte[] saida = FotoSemMetadados.limpar(jpegSujo(limpo, tiffSujo(grande, 3))).bytes();
            assertArrayEquals(exifMinimo(3), segmentos(saida).get(1).dados());
        }
    }

    @Test
    void fotoNaPosicaoNormalFicaSemExif() throws Exception {
        byte[] limpo = jpegDeVerdade();
        byte[] saida = FotoSemMetadados.limpar(jpegSujo(limpo, tiffSujo(false, 1))).bytes();
        assertTrue(segmentos(saida).stream().noneMatch(s -> s.marcador() == 0xE1));
        assertMesmaImagem(limpo, saida);
    }

    @Test
    void jfifPerdeAMiniatura() throws Exception {
        byte[] limpo = jpegDeVerdade();
        byte[] jfif = juntar(Arrays.copyOf(segmentos(limpo).get(0).dados(), 14), new byte[6]);
        jfif[12] = 2; // miniatura de 2 × 1, em RGB
        jfif[13] = 1;
        int depoisDoJfif = 4 + (((limpo[4] & 0xFF) << 8) | (limpo[5] & 0xFF));
        byte[] sujo = juntar(bytes(0xFF, 0xD8), segmento(0xE0, jfif), Arrays.copyOfRange(limpo, depoisDoJfif, limpo.length));

        Segmento saida = segmentos(FotoSemMetadados.limpar(sujo).bytes()).get(0);

        assertEquals(0xE0, saida.marcador());
        assertEquals(14, saida.dados().length);
        assertEquals(0, saida.dados()[12]);
        assertEquals(0, saida.dados()[13]);
    }

    @Test
    void jpegCortadoNoMeioDaImagemFechaNoFim() throws Exception {
        byte[] limpo = jpegDeVerdade();
        byte[] saida = FotoSemMetadados.limpar(Arrays.copyOf(limpo, limpo.length - 20)).bytes();
        assertEquals(0xD9, saida[saida.length - 1] & 0xFF);
    }

    // ---------- PNG ----------

    @Test
    void pngPerdeTextoEExifEGuardaSoAOrientacao() throws Exception {
        byte[] limpo = pngDeVerdade();

        FotoSemMetadados.Foto foto = FotoSemMetadados.limpar(pngSujo(limpo, tiffSujo(true, 8)));

        assertEquals("png", foto.extensao());
        byte[] saida = foto.bytes();
        for (String escondido : List.of(APARELHO, "Fulano-de-Tal", "xmpmeta", "LIXO-DEPOIS-DO-FIM")) {
            assertFalse(contem(saida, escondido), escondido);
        }
        List<String> esperado = new ArrayList<>(tipos(limpo));
        esperado.add(esperado.indexOf("IDAT"), "eXIf"); // o eXIf mínimo entra logo antes da imagem
        assertEquals(esperado, tipos(saida));
        Pedaco exif = pedacos(saida).stream().filter(p -> p.tipo().equals("eXIf")).findFirst().orElseThrow();
        assertArrayEquals(FotoSemMetadados.tiffComOrientacao(8), exif.dados());
        assertTrue(pedacos(saida).stream().allMatch(Pedaco::crcCerto));
        assertMesmaImagem(limpo, saida);
    }

    // ---------- Os dois ----------

    @Test
    void limparDuasVezesDaOMesmo() throws Exception {
        byte[] jpeg = FotoSemMetadados.limpar(jpegSujo(jpegDeVerdade(), tiffSujo(false, 6))).bytes();
        assertArrayEquals(jpeg, FotoSemMetadados.limpar(jpeg).bytes());
        byte[] png = FotoSemMetadados.limpar(pngSujo(pngDeVerdade(), tiffSujo(true, 8))).bytes();
        assertArrayEquals(png, FotoSemMetadados.limpar(png).bytes());
    }

    @Test
    void recusaOQueNaoEhFotoOuNaoDaParaLer() throws Exception {
        assertRecusa(FotoSemMetadados.NAO_EH_FOTO, ascii("GIF89a qualquer coisa"));
        assertRecusa(FotoSemMetadados.NAO_EH_FOTO, new byte[0]);
        assertRecusa(FotoSemMetadados.ILEGIVEL, bytes(0xFF, 0xD8, 0xFF, 0xE1, 0x00, 0x50, 'E', 'x')); // maior que o arquivo
        assertRecusa(FotoSemMetadados.ILEGIVEL, bytes(0xFF, 0xD8, 0xFF, 0xD9)); // sem imagem
        byte[] png = pngDeVerdade();
        assertRecusa(FotoSemMetadados.ILEGIVEL, Arrays.copyOf(png, 20)); // cortado no IHDR
        assertRecusa(FotoSemMetadados.ILEGIVEL, Arrays.copyOf(png, png.length - 12)); // sem o IEND
        assertRecusa(FotoSemMetadados.ILEGIVEL, juntar(Arrays.copyOf(png, 8), pedaco("tEXt", ascii("a\0b")),
                Arrays.copyOfRange(png, 8, png.length))); // o IHDR precisa vir primeiro
    }

    // ---------- Fotos de teste ----------

    /** Um degradê com um xadrez por cima, feito pelo próprio Java. */
    private static BufferedImage imagem() {
        BufferedImage imagem = new BufferedImage(96, 64, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < 64; y++) {
            for (int x = 0; x < 96; x++) {
                int xadrez = ((x / 8 + y / 8) % 2) * 60;
                imagem.setRGB(x, y, ((x * 2 + xadrez) & 0xFF) << 16 | ((y * 3) & 0xFF) << 8 | ((x + y + xadrez) & 0xFF));
            }
        }
        return imagem;
    }

    private static byte[] jpegDeVerdade() throws IOException {
        return gravar("jpg");
    }

    private static byte[] pngDeVerdade() throws IOException {
        return gravar("png");
    }

    private static byte[] gravar(String formato) throws IOException {
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(imagem(), formato, saida));
        return saida.toByteArray();
    }

    /**
     * A mesma foto com o que celulares e programas costumam pôr: EXIF (aparelho, orientação, GPS) antes do JFIF, XMP,
     * IPTC do Photoshop, um comentário e um vídeo depois do fim.
     */
    private static byte[] jpegSujo(byte[] limpo, byte[] tiff) {
        return juntar(
                bytes(0xFF, 0xD8),
                segmento(0xE1, juntar(ascii("Exif\0\0"), tiff)),
                segmento(0xE1, ascii("http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>GPSLatitude</x:xmpmeta>")),
                segmento(0xED, ascii("Photoshop 3.0\0" + "8BIM")),
                segmento(0xFE, ascii("comentario secreto")),
                Arrays.copyOfRange(limpo, 2, limpo.length), // JFIF, tabelas, imagem e fim
                ascii("VIDEO-DEPOIS-DO-FIM"));
    }

    /** A mesma foto com texto (autor), EXIF, XMP, a data e lixo depois do fim. */
    private static byte[] pngSujo(byte[] limpo, byte[] tiff) {
        int depoisDoIhdr = 8 + 25; // assinatura + IHDR (13 bytes de dados)
        return juntar(
                Arrays.copyOfRange(limpo, 0, depoisDoIhdr),
                pedaco("tEXt", ascii("Author\0Fulano-de-Tal")),
                pedaco("eXIf", tiff),
                pedaco("iTXt", ascii("XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta>GPS</x:xmpmeta>")),
                pedaco("tIME", bytes(0x07, 0xEA, 12, 4, 10, 30, 0)),
                Arrays.copyOfRange(limpo, depoisDoIhdr, limpo.length),
                ascii("LIXO-DEPOIS-DO-FIM"));
    }

    /** EXIF com o aparelho, a orientação e o GPS (uma latitude), na ordem de bytes pedida. */
    private static byte[] tiffSujo(boolean grande, int orientacao) {
        byte[] aparelho = ascii(APARELHO + "\0");
        int ondeAparelho = 8 + 2 + 3 * 12 + 4;
        int listaGps = ondeAparelho + aparelho.length;
        int latitude = listaGps + 2 + 2 * 12 + 4;
        ByteBuffer b = ByteBuffer.allocate(latitude + 24).order(grande ? ByteOrder.BIG_ENDIAN : ByteOrder.LITTLE_ENDIAN);
        b.put(ascii(grande ? "MM" : "II")).putShort((short) 42).putInt(8);
        b.putShort((short) 3);
        b.putShort((short) 0x010F).putShort((short) 2).putInt(aparelho.length).putInt(ondeAparelho);
        b.putShort((short) 0x0112).putShort((short) 3).putInt(1).putShort((short) orientacao).putShort((short) 0);
        b.putShort((short) 0x8825).putShort((short) 4).putInt(1).putInt(listaGps);
        b.putInt(0);
        b.put(aparelho);
        b.putShort((short) 2);
        b.putShort((short) 1).putShort((short) 2).putInt(2).put(ascii("S\0\0\0"));
        b.putShort((short) 2).putShort((short) 5).putInt(3).putInt(latitude);
        b.putInt(0);
        b.putInt(15).putInt(1).putInt(47).putInt(1).putInt(3000).putInt(100);
        assertEquals(b.capacity(), b.position());
        return b.array();
    }

    private static byte[] exifMinimo(int orientacao) {
        return juntar(ascii("Exif\0\0"), FotoSemMetadados.tiffComOrientacao(orientacao));
    }

    // ---------- Ler e montar ----------

    private record Segmento(int marcador, byte[] dados) {}

    /** Os segmentos de um JPEG bem formado, do primeiro depois do SOI até o SOS. */
    private static List<Segmento> segmentos(byte[] jpeg) {
        List<Segmento> lista = new ArrayList<>();
        int pos = 2;
        while (true) {
            assertEquals(0xFF, jpeg[pos] & 0xFF);
            int marcador = jpeg[pos + 1] & 0xFF;
            int tamanho = ((jpeg[pos + 2] & 0xFF) << 8) | (jpeg[pos + 3] & 0xFF);
            lista.add(new Segmento(marcador, Arrays.copyOfRange(jpeg, pos + 4, pos + 2 + tamanho)));
            if (marcador == 0xDA) return lista;
            pos += 2 + tamanho;
        }
    }

    private record Pedaco(String tipo, byte[] dados, boolean crcCerto) {}

    private static List<Pedaco> pedacos(byte[] png) {
        List<Pedaco> lista = new ArrayList<>();
        int pos = 8;
        while (pos < png.length) {
            int tamanho = ByteBuffer.wrap(png, pos, 4).getInt();
            String tipo = new String(png, pos + 4, 4, StandardCharsets.US_ASCII);
            CRC32 crc = new CRC32();
            crc.update(png, pos + 4, 4 + tamanho);
            long gravado = ByteBuffer.wrap(png, pos + 8 + tamanho, 4).getInt() & 0xFFFFFFFFL;
            lista.add(new Pedaco(tipo, Arrays.copyOfRange(png, pos + 8, pos + 8 + tamanho), crc.getValue() == gravado));
            pos += 12 + tamanho;
            if (tipo.equals("IEND")) break;
        }
        return lista;
    }

    private static List<String> tipos(byte[] png) {
        return pedacos(png).stream().map(Pedaco::tipo).toList();
    }

    private static byte[] segmento(int marcador, byte[] dados) {
        int tamanho = dados.length + 2;
        return juntar(bytes(0xFF, marcador, tamanho >> 8, tamanho & 0xFF), dados);
    }

    private static byte[] pedaco(String tipo, byte[] dados) {
        byte[] letras = ascii(tipo);
        CRC32 crc = new CRC32();
        crc.update(letras);
        crc.update(dados);
        return juntar(ByteBuffer.allocate(4).putInt(dados.length).array(), letras, dados,
                ByteBuffer.allocate(4).putInt((int) crc.getValue()).array());
    }

    private static void assertMesmaImagem(byte[] esperado, byte[] obtido) throws IOException {
        BufferedImage a = ImageIO.read(new ByteArrayInputStream(esperado));
        BufferedImage b = ImageIO.read(new ByteArrayInputStream(obtido));
        assertNotNull(b);
        assertEquals(a.getWidth(), b.getWidth());
        assertEquals(a.getHeight(), b.getHeight());
        assertArrayEquals(a.getRGB(0, 0, a.getWidth(), a.getHeight(), null, 0, a.getWidth()),
                b.getRGB(0, 0, b.getWidth(), b.getHeight(), null, 0, b.getWidth()));
    }

    private static void assertRecusa(String mensagem, byte[] arquivo) {
        FotoSemMetadados.FotoInvalida erro =
                assertThrows(FotoSemMetadados.FotoInvalida.class, () -> FotoSemMetadados.limpar(arquivo));
        assertEquals(mensagem, erro.getMessage());
    }

    private static boolean contem(byte[] d, String texto) {
        byte[] procurado = ascii(texto);
        outer:
        for (int i = 0; i + procurado.length <= d.length; i++) {
            for (int j = 0; j < procurado.length; j++) {
                if (d[i + j] != procurado[j]) continue outer;
            }
            return true;
        }
        return false;
    }

    private static byte[] juntar(byte[]... partes) {
        ByteArrayOutputStream saida = new ByteArrayOutputStream();
        for (byte[] parte : partes) saida.writeBytes(parte);
        return saida.toByteArray();
    }

    private static byte[] bytes(int... valores) {
        byte[] d = new byte[valores.length];
        for (int i = 0; i < valores.length; i++) d[i] = (byte) valores[i];
        return d;
    }

    private static byte[] ascii(String texto) {
        return texto.getBytes(StandardCharsets.US_ASCII);
    }
}
