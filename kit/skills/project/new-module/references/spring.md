# Example of a module in Spring Boot

Package `products`. Shows create, list and get. Adapt the names and the fields. The entity and the migration follow the ones that the project already has.

`shared/PageResponse.java`, used by every list:

```java
package com.example.api.shared;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

public record PageResponse<T>(List<T> items, int page, int pageSize, long total) {

	public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> map) {
		return new PageResponse<>(page.map(map).getContent(), page.getNumber() + 1, page.getSize(),
				page.getTotalElements());
	}
}
```

`products/ProductRepository.java`:

```java
package com.example.api.products;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface ProductRepository extends JpaRepository<Product, UUID> {

	Page<Product> findByNameContainingIgnoreCase(String name, Pageable pageable);
}
```

`products/ProductService.java`:

```java
package com.example.api.products;

import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.api.shared.NotFoundException;

@Service
@Transactional(readOnly = true)
class ProductService {

	private final ProductRepository products;

	ProductService(ProductRepository products) {
		this.products = products;
	}

	@Transactional
	Product create(String name, BigDecimal price) {
		return products.save(new Product(name, price));
	}

	Page<Product> list(String search, int page, int pageSize) {
		return products.findByNameContainingIgnoreCase(search,
				PageRequest.of(page - 1, pageSize, Sort.by("name", "id")));
	}

	Product get(UUID id) {
		return products.findById(id).orElseThrow(() -> new NotFoundException("Product not found"));
	}
}
```

`products/ProductController.java`, without the imports:

```java
@RestController
@RequestMapping("/products")
class ProductController {

	record CreateProduct(@NotBlank @Size(max = 120) String name,
			@NotNull @PositiveOrZero @Digits(integer = 12, fraction = 2) BigDecimal price) {
	}

	/** Money leaves as text, so that no client reads it as floating point. */
	record ProductResponse(UUID id, String name, String price, Instant createdAt) {

		static ProductResponse of(Product product) {
			return new ProductResponse(product.getId(), product.getName(),
					product.getPrice().setScale(2, RoundingMode.UNNECESSARY).toPlainString(), product.getCreatedAt());
		}
	}

	private final ProductService products;

	ProductController(ProductService products) {
		this.products = products;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ProductResponse create(@Valid @RequestBody CreateProduct body) {
		return ProductResponse.of(products.create(body.name().strip(), body.price()));
	}

	@GetMapping
	PageResponse<ProductResponse> list(@RequestParam(defaultValue = "1") @Min(1) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int pageSize,
			@RequestParam(defaultValue = "") String search) {
		return PageResponse.of(products.list(search, page, pageSize), ProductResponse::of);
	}

	@GetMapping("/{id}")
	ProductResponse get(@PathVariable UUID id) {
		return ProductResponse.of(products.get(id));
	}
}
```

## Duplicates

Spring throws `DataIntegrityViolationException` when a `UNIQUE` is broken. Use `saveAndFlush`, because `save` only reaches the database at the end of the transaction, outside your `try`:

```java
try {
	return products.saveAndFlush(new Product(name, price));
} catch (DataIntegrityViolationException exception) {
	throw new ConflictException("There is already a product with this name");
}
```

`ConflictException` is handled in `ProblemHandler` like `NotFoundException`, with status 409.

## Test

```java
@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProductTests {

	@Autowired
	MockMvc http;

	@Test
	void createsAProductAndFindsItByName() throws Exception {
		http.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON)
				.content("{\"name\":\"Coffee\",\"price\":\"10.50\"}")).andExpect(status().isCreated());
		http.perform(get("/api/products?search=cof")).andExpect(status().isOk())
				.andExpect(jsonPath("$.total").value(1))
				.andExpect(jsonPath("$.items[0].price").value("10.50"));
	}

	@Test
	void limitsThePageSize() throws Exception {
		http.perform(get("/api/products?pageSize=1000")).andExpect(status().isUnprocessableContent())
				.andExpect(jsonPath("$.errors[0].field").value("pageSize"));
	}
}
```
