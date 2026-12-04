import { ProductEntity } from "../domain/entities/ProductEntity";

export interface IProductRepository {
  findById(id: string): Promise<ProductEntity | null>;
  findByBarcode(barcode: string): Promise<ProductEntity | null>;
  findBySku(sku: string): Promise<ProductEntity | null>;
  findAllWithBatches(): Promise<ProductEntity[]>;
  save(product: ProductEntity): Promise<ProductEntity>;
}
