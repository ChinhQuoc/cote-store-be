import { ApiProperty } from '@nestjs/swagger';

export class ProductSummaryDto {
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
