package com.__PACKAGE__.products;

import com.__PACKAGE__.products.ProductController.CreateProduct;
import com.__PACKAGE__.products.ProductController.UpdateProduct;
import com.__PACKAGE__.shared.Duplicate;
import com.__PACKAGE__.shared.Text;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
class ProductService {

	private final ProductRepository products;

	ProductService(ProductRepository products) {
		this.products = products;
	}

	Page<Product> list(String search, Boolean active, int page, int pageSize) {
		return products.search(Text.normalize(search.strip()), active,
				PageRequest.of(page - 1, pageSize, Sort.by("sortName", "id")));
	}

	Product get(UUID id) {
		return products.findById(id).orElseThrow(ProductService::notFound);
	}

	@Transactional
	Product create(CreateProduct data) {
		return save(new Product(data.name(), new BigDecimal(data.price()), data.active() == null || data.active()));
	}

	@Transactional
	Product update(UUID id, UpdateProduct changes) {
		var product = get(id);
		if (changes.name() != null) {
			product.setName(changes.name());
		}
		if (changes.price() != null) {
			product.setPrice(new BigDecimal(changes.price()));
		}
		if (changes.active() != null) {
			product.setActive(changes.active());
		}
		return save(product);
	}

	@Transactional
	void remove(UUID id) {
		if (products.remove(id) == 0) {
			throw notFound();
		}
	}

	// The database decides what is a duplicate: checking first and saving later
	// fails when two requests arrive together. The flush brings the error here.
	private Product save(Product product) {
		try {
			return products.saveAndFlush(product);
		}
		catch (DataIntegrityViolationException exception) {
			if (!Duplicate.is(exception)) {
				throw exception;
			}
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um produto com este nome", exception);
		}
	}

	private static ResponseStatusException notFound() {
		return new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto não encontrado");
	}
}
