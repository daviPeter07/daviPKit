package com.__PACKAGE__.products;

import com.__PACKAGE__.shared.Text;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.UuidGenerator;

@Entity
@Table(name = "products")
@DynamicUpdate // only what changed, so that two people can change different fields together
class Product {

	@Id
	@UuidGenerator(style = UuidGenerator.Style.VERSION_7)
	private UUID id;

	private String name;

	private String sortName;

	private BigDecimal price;

	private boolean active;

	@CreationTimestamp
	private Instant createdAt;

	@UpdateTimestamp
	private Instant updatedAt;

	protected Product() {
	}

	Product(String name, BigDecimal price, boolean active) {
		setName(name);
		this.price = price;
		this.active = active;
	}

	void setName(String name) {
		this.name = name;
		this.sortName = Text.normalize(name);
	}

	void setPrice(BigDecimal price) {
		this.price = price;
	}

	void setActive(boolean active) {
		this.active = active;
	}

	UUID getId() {
		return id;
	}

	String getName() {
		return name;
	}

	BigDecimal getPrice() {
		return price;
	}

	boolean isActive() {
		return active;
	}

	Instant getCreatedAt() {
		return createdAt;
	}

	Instant getUpdatedAt() {
		return updatedAt;
	}
}
