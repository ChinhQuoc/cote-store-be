export const PRODUCT_TABLE = 'app.products';
export const BRAND_TABLE = 'app.brands';
export const VARIANT_TABLE = 'app.product_variants';
export const ATTRIBUTE_TABLE = 'app.attributes';
export const VALUE_TABLE = 'app.attribute_values';
export const VARIANT_VALUE_TABLE = 'app.variant_attribute_values';

export interface ProductRow {
  slug: string;
  name: string;
  brand: string;
  price: string;
  stock: number;
  color: string | null;
  swatch: string | null;
}
