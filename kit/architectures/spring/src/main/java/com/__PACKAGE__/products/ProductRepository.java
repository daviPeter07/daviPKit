package com.__PACKAGE__.products;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface ProductRepository extends JpaRepository<Product, UUID> {

	/** A null active brings both. escape: who searches for % or _ wants the character. */
	@Query("""
			select p from Product p
			where p.sortName like %:#{escape(#search)}% escape :#{escapeCharacter()}
			and (:active is null or p.active = :active)
			""")
	Page<Product> search(String search, Boolean active, Pageable page);

	@Modifying
	@Query("delete from Product p where p.id = :id")
	int remove(UUID id);
}
