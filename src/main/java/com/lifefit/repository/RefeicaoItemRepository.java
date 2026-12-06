package com.lifefit.repository;

import com.lifefit.model.RefeicaoItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface RefeicaoItemRepository extends JpaRepository<RefeicaoItem, Long> {
    List<RefeicaoItem> findByRefeicaoIdInOrderByOrdemAsc(Collection<Long> refeicaoIds);
    void deleteByRefeicaoIdIn(Collection<Long> refeicaoIds);
}
