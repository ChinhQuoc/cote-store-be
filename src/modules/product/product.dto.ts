import { ApiProperty } from '@nestjs/swagger';

export class ProductImageDto {
  @ApiProperty() alt!: string;
  @ApiProperty() thumbnail!: string;
  @ApiProperty() card!: string;
  @ApiProperty() large!: string;
}

export class ProductSummaryDto {
  @ApiProperty({ type: String, nullable: true, example: '175.00' }) compareAt!:
    string | null;
  @ApiProperty({ type: ProductImageDto, nullable: true })
  image!: ProductImageDto | null;

  @ApiProperty({ example: 'merino-crewneck' })
  slug!: string;

  @ApiProperty({ example: 'Merino crewneck' })
  name!: string;

  @ApiProperty({ example: 'Maison Vale' })
  brand!: string;

  @ApiProperty({
    example: '145.00',
    description: 'Decimal amount encoded as a string.',
  })
  price!: string;

  @ApiProperty({ example: true })
  available!: boolean;

  @ApiProperty({ type: String, nullable: true, example: 'Oat' })
  color!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '#D7C4A8' })
  swatch!: string | null;
}

export class ProductVariantDto {
  @ApiProperty() id!: string;
  @ApiProperty() sku!: string;
  @ApiProperty() price!: string;
  @ApiProperty({ type: String, nullable: true }) compareAt!: string | null;
  @ApiProperty() available!: boolean;
  @ApiProperty({ type: String, nullable: true }) color!: string | null;
  @ApiProperty({ type: String, nullable: true }) swatch!: string | null;
  @ApiProperty({ type: String, nullable: true }) size!: string | null;
  @ApiProperty({ type: [ProductImageDto] }) images!: ProductImageDto[];
}
export class ProductDetailDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
  @ApiProperty() brand!: string;
  @ApiProperty({ type: String, nullable: true }) description!: string | null;
  @ApiProperty({ type: String, nullable: true }) care!: string | null;
  @ApiProperty({ type: [ProductVariantDto] }) variants!: ProductVariantDto[];
}
