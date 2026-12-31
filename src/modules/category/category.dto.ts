import { ApiProperty } from '@nestjs/swagger';
export class CategoryDto {
  @ApiProperty({ example: 'demo-shirts' })
  slug!: string;
  @ApiProperty({ example: 'Shirts' })
  name!: string;
}
