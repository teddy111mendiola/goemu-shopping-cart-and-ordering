/**
 * Swagger/OpenAPI Configuration
 * API documentation for GoEmu Backend
 */

import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env.js';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'GoEmu Backend API',
    version: '1.0.0',
    description: 'REST API for GoEmu Shopping Cart with NBN/Telecom Services integration',
    contact: {
      name: 'GoEmu Development Team',
      email: 'dev@goemu.com',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: `http://localhost:${env.port}`,
      description: 'Development server',
    },
    {
      url: 'https://api.goemu.com',
      description: 'Production server',
    },
  ],
  tags: [
    {
      name: 'Health',
      description: 'Health check endpoints',
    },
    {
      name: 'Authentication',
      description: 'Splynx-based customer authentication endpoints',
    },
    {
      name: 'Customers',
      description: 'Customer management endpoints (Splynx integration)',
    },
    {
      name: 'Orders',
      description: 'Order management endpoints',
    },
    {
      name: 'NBN',
      description: 'NBN/Broadband service endpoints via Leaptel Wholesale API',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token',
      },
    },
    schemas: {
      // ==========================================
      // NBN API Schemas
      // ==========================================
      NBNAddressSearchRequest: {
        type: 'object',
        required: ['query'],
        properties: {
          query: {
            type: 'string',
            description: 'Address search query string',
            example: '123 Main St, Melbourne VIC 3000',
          },
        },
      },
      NBNAddress: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'Unique location identifier',
            example: 'LOC123456',
          },
          address: {
            type: 'string',
            description: 'Formatted address string',
            example: '123 Main St, Melbourne VIC 3000',
          },
          serviceClass: {
            type: 'string',
            description: 'NBN service class',
            example: '32',
          },
          techType: {
            type: 'string',
            description: 'NBN technology type',
            example: 'FTTP',
            enum: ['FTTP', 'FTTC', 'FTTN', 'FTTB', 'HFC', 'WIRELESS', 'SATELLITE'],
          },
          latitude: {
            type: 'number',
            format: 'float',
            description: 'Latitude coordinate',
            example: -37.8136,
          },
          longitude: {
            type: 'number',
            format: 'float',
            description: 'Longitude coordinate',
            example: 144.9631,
          },
        },
      },
      NBNAddressSearchResponse: {
        type: 'object',
        properties: {
          results: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/NBNAddress',
            },
          },
          count: {
            type: 'integer',
            description: 'Total number of results',
            example: 1,
          },
        },
      },
      NBNQualifyRequest: {
        type: 'object',
        required: ['locationId'],
        properties: {
          locationId: {
            type: 'string',
            description: 'NBN location identifier from address search',
            example: 'LOC123456',
          },
        },
      },
      NBNSpeedTier: {
        type: 'object',
        properties: {
          tier: {
            type: 'string',
            description: 'Speed tier name',
            example: 'NBN50',
          },
          downloadSpeed: {
            type: 'number',
            description: 'Download speed in Mbps',
            example: 50,
          },
          uploadSpeed: {
            type: 'number',
            description: 'Upload speed in Mbps',
            example: 20,
          },
          available: {
            type: 'boolean',
            description: 'Whether this tier is available',
            example: true,
          },
        },
      },
      NBNServiceAvailability: {
        type: 'object',
        properties: {
          available: {
            type: 'boolean',
            description: 'Whether NBN service is available',
            example: true,
          },
          locationId: {
            type: 'string',
            description: 'Location identifier',
            example: 'LOC123456',
          },
          address: {
            type: 'string',
            description: 'Full address',
            example: '123 Main St, Melbourne VIC 3000',
          },
          serviceClass: {
            type: 'string',
            description: 'NBN service class',
            example: '32',
          },
          techType: {
            type: 'string',
            description: 'NBN technology type',
            example: 'FTTP',
          },
          speedTiers: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/NBNSpeedTier',
            },
          },
          reasonCode: {
            type: 'string',
            description: 'Reason code if not available',
            example: 'AREA_NOT_SERVICEABLE',
          },
          reasonDescription: {
            type: 'string',
            description: 'Human-readable reason description',
            example: 'NBN is not yet available in this area',
          },
        },
      },
      NBNQualifyResponse: {
        type: 'object',
        properties: {
          serviceAvailability: {
            $ref: '#/components/schemas/NBNServiceAvailability',
          },
        },
      },
      NBNOrderRequest: {
        type: 'object',
        required: ['customerId', 'locationId', 'productId', 'speedTier', 'contactName', 'contactPhone', 'contactEmail'],
        properties: {
          customerId: {
            type: 'string',
            description: 'Customer identifier',
            example: 'cust-123',
          },
          locationId: {
            type: 'string',
            description: 'NBN location identifier',
            example: 'LOC123456',
          },
          productId: {
            type: 'string',
            description: 'Product/plan identifier',
            example: 'prod-nbn50',
          },
          speedTier: {
            type: 'string',
            description: 'Selected speed tier',
            example: 'NBN50',
          },
          installationDate: {
            type: 'string',
            format: 'date',
            description: 'Preferred installation date (ISO 8601)',
            example: '2026-03-01',
          },
          modemRequired: {
            type: 'boolean',
            description: 'Whether customer needs a modem',
            example: true,
          },
          contactName: {
            type: 'string',
            description: 'Contact person full name',
            example: 'John Doe',
          },
          contactPhone: {
            type: 'string',
            description: 'Contact phone number',
            example: '0400123456',
          },
          contactEmail: {
            type: 'string',
            format: 'email',
            description: 'Contact email address',
            example: 'john@example.com',
          },
        },
      },
      NBNOrderResponse: {
        type: 'object',
        properties: {
          orderId: {
            type: 'string',
            description: 'Unique order identifier',
            example: 'ORD-789',
          },
          status: {
            type: 'string',
            description: 'Order status',
            example: 'pending',
            enum: ['pending', 'processing', 'scheduled', 'active', 'cancelled'],
          },
          orderDate: {
            type: 'string',
            format: 'date-time',
            description: 'Order creation timestamp',
            example: '2026-02-11T10:30:00Z',
          },
          customerId: {
            type: 'string',
            description: 'Customer identifier',
            example: 'cust-123',
          },
          locationId: {
            type: 'string',
            description: 'NBN location identifier',
            example: 'LOC123456',
          },
          serviceId: {
            type: 'string',
            description: 'Assigned service identifier',
            example: 'SVC-456',
          },
          expectedActivationDate: {
            type: 'string',
            format: 'date',
            description: 'Expected activation date',
            example: '2026-03-01',
          },
          message: {
            type: 'string',
            description: 'Additional information or instructions',
            example: 'Your order has been received and is being processed',
          },
        },
      },
      NBNActivateRequest: {
        type: 'object',
        required: ['orderId', 'customerId', 'serviceId'],
        properties: {
          orderId: {
            type: 'string',
            description: 'Order identifier',
            example: 'ORD-789',
          },
          customerId: {
            type: 'string',
            description: 'Customer identifier',
            example: 'cust-123',
          },
          serviceId: {
            type: 'string',
            description: 'Service identifier to activate',
            example: 'SVC-456',
          },
          activationDate: {
            type: 'string',
            format: 'date',
            description: 'Desired activation date',
            example: '2026-03-01',
          },
        },
      },
      NBNActivateResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            description: 'Whether activation was successful',
            example: true,
          },
          serviceId: {
            type: 'string',
            description: 'Service identifier',
            example: 'SVC-456',
          },
          orderId: {
            type: 'string',
            description: 'Order identifier',
            example: 'ORD-789',
          },
          status: {
            type: 'string',
            description: 'Service status',
            example: 'active',
            enum: ['active', 'pending', 'failed'],
          },
          activatedAt: {
            type: 'string',
            format: 'date-time',
            description: 'Activation timestamp',
            example: '2026-03-01T09:00:00Z',
          },
          message: {
            type: 'string',
            description: 'Activation message',
            example: 'Service has been activated successfully',
          },
          serviceDetails: {
            type: 'object',
            properties: {
              speedTier: {
                type: 'string',
                example: 'NBN50',
              },
              ipAddress: {
                type: 'string',
                example: '203.0.113.45',
              },
              username: {
                type: 'string',
                example: 'user@nbn.net.au',
              },
            },
          },
        },
      },
      // ==========================================
      // Authentication Schemas
      // ==========================================
      LoginRequest: {
        type: 'object',
        required: ['login', 'password'],
        properties: {
          login: {
            type: 'string',
            description: 'Customer login (username or email)',
            example: 'customer@example.com',
          },
          password: {
            type: 'string',
            description: 'Customer password',
            example: 'password123',
          },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            description: 'Login success status',
            example: true,
          },
          customer: {
            type: 'object',
            description: 'Customer profile information',
            properties: {
              id: {
                type: 'number',
                description: 'Splynx customer ID',
                example: 12345,
              },
              login: {
                type: 'string',
                description: 'Customer login',
                example: 'customer@example.com',
              },
              email: {
                type: 'string',
                description: 'Customer email',
                example: 'customer@example.com',
              },
              name: {
                type: 'string',
                description: 'Customer name',
                example: 'John Doe',
              },
            },
          },
        },
      },
      CustomerProfile: {
        type: 'object',
        properties: {
          id: {
            type: 'number',
            description: 'Splynx customer ID',
            example: 12345,
          },
          login: {
            type: 'string',
            description: 'Customer login',
            example: 'customer@example.com',
          },
          email: {
            type: 'string',
            description: 'Customer email',
            example: 'customer@example.com',
          },
          name: {
            type: 'string',
            description: 'Customer name',
            example: 'John Doe',
          },
          status: {
            type: 'string',
            description: 'Customer account status',
            example: 'active',
          },
          phone: {
            type: 'string',
            description: 'Customer phone number',
            example: '0400123456',
          },
        },
      },
      RefreshResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            description: 'Token refresh success status',
            example: true,
          },
          message: {
            type: 'string',
            description: 'Success message',
            example: 'Tokens refreshed successfully',
          },
        },
      },
      LogoutResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            description: 'Logout success status',
            example: true,
          },
          message: {
            type: 'string',
            description: 'Logout confirmation message',
            example: 'Logged out successfully',
          },
        },
      },
      // ==========================================
      // Customer Management Schemas
      // ==========================================
      CreateCustomerRequest: {
        type: 'object',
        required: ['login', 'password', 'name', 'email'],
        properties: {
          login: {
            type: 'string',
            description: 'Customer login username',
            example: 'testcustomer',
          },
          password: {
            type: 'string',
            description: 'Customer password',
            example: 'Test123!@#',
          },
          name: {
            type: 'string',
            description: 'Customer full name',
            example: 'Test Customer',
          },
          email: {
            type: 'string',
            format: 'email',
            description: 'Customer email address',
            example: 'testcustomer@example.com',
          },
          phone: {
            type: 'string',
            description: 'Customer phone number',
            example: '0400000000',
          },
          street_1: {
            type: 'string',
            description: 'Street address',
            example: '123 Test Street',
          },
          city: {
            type: 'string',
            description: 'City',
            example: 'Melbourne',
          },
          zip_code: {
            type: 'string',
            description: 'ZIP/Postal code',
            example: '3000',
          },
          status: {
            type: 'string',
            enum: ['new', 'active', 'inactive', 'blocked'],
            description: 'Customer account status',
            example: 'active',
          },
        },
      },
      CreateCustomerResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            description: 'Operation success status',
            example: true,
          },
          message: {
            type: 'string',
            description: 'Success message',
            example: 'Customer created successfully',
          },
          customer: {
            type: 'object',
            properties: {
              id: {
                type: 'number',
                description: 'Splynx customer ID',
                example: 12345,
              },
              login: {
                type: 'string',
                description: 'Customer login',
                example: 'testcustomer',
              },
              email: {
                type: 'string',
                description: 'Customer email',
                example: 'testcustomer@example.com',
              },
              name: {
                type: 'string',
                description: 'Customer name',
                example: 'Test Customer',
              },
              status: {
                type: 'string',
                description: 'Account status',
                example: 'active',
              },
            },
          },
          credentials: {
            type: 'object',
            description: 'Login credentials (save these - password cannot be retrieved later)',
            properties: {
              login: {
                type: 'string',
                example: 'testcustomer',
              },
              password: {
                type: 'string',
                example: 'Test123!@#',
              },
              note: {
                type: 'string',
                example: 'Save these credentials - password cannot be retrieved later',
              },
            },
          },
        },
      },
      SplynxCustomer: {
        type: 'object',
        properties: {
          id: {
            type: 'number',
            description: 'Splynx customer ID',
            example: 12345,
          },
          login: {
            type: 'string',
            description: 'Customer login',
            example: 'testcustomer',
          },
          email: {
            type: 'string',
            description: 'Customer email',
            example: 'testcustomer@example.com',
          },
          name: {
            type: 'string',
            description: 'Customer name',
            example: 'Test Customer',
          },
          phone: {
            type: 'string',
            description: 'Phone number',
            example: '0400000000',
          },
          status: {
            type: 'string',
            description: 'Account status',
            example: 'active',
          },
          street_1: {
            type: 'string',
            description: 'Street address',
            example: '123 Test Street',
          },
          city: {
            type: 'string',
            description: 'City',
            example: 'Melbourne',
          },
          zip_code: {
            type: 'string',
            description: 'ZIP/Postal code',
            example: '3000',
          },
          created_date: {
            type: 'string',
            format: 'date-time',
            description: 'Account creation date',
            example: '2026-02-17T00:00:00Z',
          },
        },
      },
      // ==========================================
      // Error Response Schema
      // ==========================================
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'string',
            description: 'Error title',
            example: 'Failed to search addresses - Swagger',
          },
          message: {
            type: 'string',
            description: 'Detailed error message',
            example: 'Invalid request parameters',
          },
        },
      },
    },
  },
};

const options: swaggerJsdoc.Options = {
  definition: swaggerDefinition,
  // Path to the API routes files (for JSDoc comments)
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
