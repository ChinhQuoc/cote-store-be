export const PRODUCT_TABLE = 'app.products';
export const BRAND_TABLE = 'app.brands';
export const VARIANT_TABLE = 'app.product_variants';
export const ATTRIBUTE_TABLE = 'app.attributes';
export const VALUE_TABLE = 'app.attribute_values';
export const VARIANT_VALUE_TABLE = 'app.variant_attribute_values';

export const IMAGE_TABLE = 'app.product_images';
export const VARIANT_IMAGE_TABLE = 'app.variant_images';

export interface ProductRow {
  images: { key: string; alt: string }[] | null;
  slug: string;
  name: string;
  brand: string;
  price: string;
  compareAt: string | null;
  stock: number;
  color: string | null;
  swatch: string | null;
}

export interface VariantRow extends ProductRow {
  id: string;
  sku: string;
  size: string | null;
  description: string | null;
  care: string | null;
}

export const INVENTORY_TABLE = 'app.inventory_movements';
