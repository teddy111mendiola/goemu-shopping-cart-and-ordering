import { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { productsService, ProductFilter } from '../services/products.service.js';

export class ProductsController {
  /** GET /api/products */
  async getProducts(req: Request, res: Response) {
    const filter: ProductFilter = {};

    if (req.query.type) filter.type = req.query.type as ProductFilter['type'];
    if (req.query.minPrice) filter.minPrice = parseFloat(req.query.minPrice as string);
    if (req.query.maxPrice) filter.maxPrice = parseFloat(req.query.maxPrice as string);
    if (req.query.search) filter.search = req.query.search as string;

    try {
      const products = await productsService.getProducts(filter);
      res.json({ success: true, data: products, count: products.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching products');
      res.status(500).json({ success: false, error: 'Failed to fetch products from Splynx' });
    }
  }

  /** GET /api/products/:id */
  async getProductById(req: Request, res: Response) {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      return res.status(400).json({ success: false, error: 'Invalid product ID' });
    }

    const type = (req.query.type as ProductFilter['type']) ?? 'internet';

    try {
      const product = await productsService.getProductById(id, type);

      if (!product) {
        return res.status(404).json({ success: false, error: 'Product not found' });
      }

      res.json({ success: true, data: product });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching product');
      res.status(500).json({ success: false, error: 'Failed to fetch product from Splynx' });
    }
  }

  /** GET /api/products/nbn/plans */
  async getNBNPlans(_req: Request, res: Response) {
    try {
      const plans = await productsService.getNBNPlans();
      res.json({ success: true, data: plans, count: plans.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching NBN plans');
      res.status(500).json({ success: false, error: 'Failed to fetch NBN plans from Splynx' });
    }
  }

  /** GET /api/products/mobile/plans */
  async getMobilePlans(_req: Request, res: Response) {
    try {
      const plans = await productsService.getMobilePlans();
      res.json({ success: true, data: plans, count: plans.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching mobile plans');
      res.status(500).json({ success: false, error: 'Failed to fetch mobile plans from Splynx' });
    }
  }

  /** GET /api/products/cloudtalk/plans */
  async getCloudTalkPlans(_req: Request, res: Response) {
    try {
      const plans = await productsService.getVoicePlans();
      res.json({ success: true, data: plans, count: plans.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching CloudTalk plans');
      res.status(500).json({ success: false, error: 'Failed to fetch CloudTalk plans from Splynx' });
    }
  }

  /** GET /api/products/it-services */
  async getITServices(_req: Request, res: Response) {
    try {
      const services = await productsService.getITServices();
      res.json({ success: true, data: services, count: services.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching IT services');
      res.status(500).json({ success: false, error: 'Failed to fetch IT services from Splynx' });
    }
  }

  /** GET /api/products/featured */
  async getFeaturedProducts(req: Request, res: Response) {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 6;

    try {
      const products = await productsService.getFeaturedProducts(limit);
      res.json({ success: true, data: products, count: products.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching featured products');
      res.status(500).json({ success: false, error: 'Failed to fetch featured products' });
    }
  }

  /** GET /api/products/search?q= */
  async searchProducts(req: Request, res: Response) {
    const query = req.query.q as string;

    if (!query) {
      return res.status(400).json({ success: false, error: 'Search query is required' });
    }

    try {
      const products = await productsService.searchProducts(query);
      res.json({ success: true, data: products, count: products.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error searching products');
      res.status(500).json({ success: false, error: 'Failed to search products' });
    }
  }

  /** GET /api/products/customer/:customerId/services/:serviceId */
  async getCustomerServiceById(req: Request, res: Response) {
    const customerId = parseInt(req.params.customerId);
    const serviceId = parseInt(req.params.serviceId);

    if (isNaN(customerId) || isNaN(serviceId)) {
      return res.status(400).json({ success: false, error: 'Invalid customer ID or service ID' });
    }

    try {
      const service = await productsService.getCustomerServiceById(customerId, serviceId);

      if (!service) {
        return res.status(404).json({ success: false, error: 'Service not found' });
      }

      res.json({ success: true, data: service });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching customer service');
      res.status(500).json({ success: false, error: 'Failed to fetch service from Splynx' });
    }
  }

  /** GET /api/products/customer/:customerId/services */
  async getCustomerServices(req: Request, res: Response) {
    const customerId = parseInt(req.params.customerId);

    if (isNaN(customerId)) {
      return res.status(400).json({ success: false, error: 'Invalid customer ID' });
    }

    try {
      const services = await productsService.getCustomerServices(customerId);
      res.json({ success: true, data: services });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Products Controller] Error fetching customer services');
      res.status(500).json({ success: false, error: 'Failed to fetch customer services from Splynx' });
    }
  }
}

export const productsController = new ProductsController();
