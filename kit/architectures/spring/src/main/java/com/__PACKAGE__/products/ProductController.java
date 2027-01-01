package com.__PACKAGE__.products;

import com.__PACKAGE__.shared.PageResponse;
import com.__PACKAGE__.shared.Text;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize; // dp:auth
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/products")
class ProductController {

	// Money is text, not number: many clients read a JSON number as floating point.
	private static final String PRICE = "\\d{1,12}(\\.\\d{1,2})?";

	private static final String PRICE_MESSAGE = "Informe um valor com até 2 casas decimais";

	record CreateProduct(@NotBlank(message = "Informe o nome") @Size(max = 120) String name,
			@NotNull(message = "Informe o preço") @Pattern(regexp = PRICE, message = PRICE_MESSAGE) String price,
			Boolean active) {

		CreateProduct {
			name = Text.strip(name);
		}
	}

	/** What is null was not sent, and does not change. */
	record UpdateProduct(@Size(min = 1, message = "Informe o nome") @Size(max = 120) String name,
			@Pattern(regexp = PRICE, message = PRICE_MESSAGE) String price, Boolean active) {

		UpdateProduct {
			name = Text.strip(name);
		}
	}

	record ProductResponse(UUID id, String name, String price, boolean active, Instant createdAt, Instant updatedAt) {

		static ProductResponse of(Product product) {
			return new ProductResponse(product.getId(), product.getName(),
					product.getPrice().setScale(2, RoundingMode.UNNECESSARY).toPlainString(), product.isActive(),
					product.getCreatedAt(), product.getUpdatedAt());
		}
	}

	private final ProductService products;

	ProductController(ProductService products) {
		this.products = products;
	}

	@GetMapping
	@PreAuthorize("hasAuthority('products:read')") // dp:auth
	PageResponse<ProductResponse> list(@RequestParam(defaultValue = "1") @Min(1) @Max(1_000_000) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int pageSize,
			@RequestParam(defaultValue = "") String search, @RequestParam(required = false) Boolean active) {
		return PageResponse.of(products.list(search, active, page, pageSize), ProductResponse::of);
	}

	@GetMapping("/{id}")
	@PreAuthorize("hasAuthority('products:read')") // dp:auth
	ProductResponse get(@PathVariable UUID id) {
		return ProductResponse.of(products.get(id));
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize("hasAuthority('products:write')") // dp:auth
	ProductResponse create(@Valid @RequestBody CreateProduct body) {
		return ProductResponse.of(products.create(body));
	}

	@PatchMapping("/{id}")
	@PreAuthorize("hasAuthority('products:write')") // dp:auth
	ProductResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateProduct body) {
		return ProductResponse.of(products.update(id, body));
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@PreAuthorize("hasAuthority('products:write')") // dp:auth
	void remove(@PathVariable UUID id) {
		products.remove(id);
	}
}
