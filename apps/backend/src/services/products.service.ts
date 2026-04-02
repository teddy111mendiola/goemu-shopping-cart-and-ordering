import {
  splynxTariffsService,
  InternetPlan,
  CustomerInternetService,
} from './integrations/splynx-tariffs.service.js';

export interface ProductFilter {
  type?: 'internet' | 'voice' | 'custom';
  minPrice?: number;
  maxPrice?: number;
  search?: string;
}

export class ProductsService {
  async getProducts(filter?: ProductFilter): Promise<InternetPlan[]> {
    const allTariffs = await splynxTariffsService.getAllTariffs();

    let products: InternetPlan[] = [
      ...allTariffs.internet,
      ...allTariffs.voice,
      ...allTariffs.custom,
    ];

    if (filter?.type) {
      products = products.filter((p) => p.type === filter.type);
    }

    if (filter?.minPrice != null) {
      products = products.filter((p) => p.price >= filter.minPrice!);
    }

    if (filter?.maxPrice != null) {
      products = products.filter((p) => p.price <= filter.maxPrice!);
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description?.toLowerCase().includes(q) ?? false)
      );
    }

    return products;
  }

  async getProductById(id: number, type: 'internet' | 'voice' | 'custom' = 'internet'): Promise<InternetPlan | null> {
    return splynxTariffsService.getTariffById(id, type);
  }

  async getNBNPlans(): Promise<InternetPlan[]> {
    return splynxTariffsService.getInternetTariffs();
  }

  async getVoicePlans(): Promise<InternetPlan[]> {
    return splynxTariffsService.getVoiceTariffs();
  }

  // Both mobile and IT come from custom tariffs — fetch once, split by name
  async getMobilePlans(): Promise<InternetPlan[]> {
    const custom = await splynxTariffsService.getCustomTariffs();
    return custom.filter((t) => {
      const name = t.name.toLowerCase();
      return name.includes('mobile') || name.includes('sim');
    });
  }

  async getITServices(): Promise<InternetPlan[]> {
    const custom = await splynxTariffsService.getCustomTariffs();
    return custom.filter((t) => {
      const name = t.name.toLowerCase();
      return (
        name.includes('it') ||
        name.includes('support') ||
        name.includes('hosting') ||
        name.includes('microsoft') ||
        name.includes('m365')
      );
    });
  }

  async getFeaturedProducts(limit = 6): Promise<InternetPlan[]> {
    const all = await this.getProducts();
    return all.sort((a, b) => a.price - b.price).slice(0, limit);
  }

  async searchProducts(query: string): Promise<InternetPlan[]> {
    return this.getProducts({ search: query });
  }

  async getCustomerServices(customerId: number): Promise<{
    internet: CustomerInternetService[];
    voice: CustomerInternetService[];
  }> {
    return splynxTariffsService.getAllCustomerServices(customerId);
  }

  async getCustomerServiceById(
    customerId: number,
    serviceId: number
  ): Promise<CustomerInternetService | null> {
    return splynxTariffsService.getCustomerInternetServiceById(customerId, serviceId);
  }
}

export const productsService = new ProductsService();
