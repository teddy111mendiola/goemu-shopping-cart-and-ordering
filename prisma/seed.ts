import { PrismaClient, ProductType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...\n');

  // Clear existing products (optional - remove if you want to keep existing data)
  console.log('🗑️  Clearing existing products...');
  await prisma.product.deleteMany({});
  console.log('✅ Products cleared\n');

  // ============================================
  // NBN PRODUCTS
  // ============================================
  console.log('📡 Seeding NBN products...');

  const nbnProducts = [
    {
      name: 'NBN 25/5 Basic',
      description: 'Perfect for light browsing and streaming. Ideal for 1-2 people.',
      productType: ProductType.NBN,
      price: 59.00,
      stock: 999,
      active: true,
      splynxTariffId: 3,
      supplierPlanId: 'leaptel_nbn_25_5',
      metadata: {
        downloadSpeed: 25,
        uploadSpeed: 5,
        technology: ['FTTP', 'FTTC', 'FTTN', 'HFC', 'Fixed Wireless'],
        dataAllowance: 'Unlimited',
        typicalEveningSpeed: '25 Mbps',
        features: [
          'Unlimited data',
          'No lock-in contract',
          'Australian support',
          '30-day money back guarantee'
        ],
        suitableFor: ['Light browsing', 'Email', 'Social media', 'SD streaming'],
        recommendedUsers: '1-2 people'
      }
    },
    {
      name: 'NBN 50/20 Standard',
      description: 'Great for streaming and general internet use. Perfect for small families.',
      productType: ProductType.NBN,
      price: 79.00,
      stock: 999,
      active: true,
      splynxTariffId: 4,
      supplierPlanId: 'leaptel_nbn_50_20',
      metadata: {
        downloadSpeed: 50,
        uploadSpeed: 20,
        technology: ['FTTP', 'FTTC', 'HFC'],
        dataAllowance: 'Unlimited',
        typicalEveningSpeed: '50 Mbps',
        features: [
          'Unlimited data',
          'No lock-in contract',
          'Australian support',
          'HD streaming capable',
          '30-day money back guarantee'
        ],
        suitableFor: ['HD streaming', 'Online gaming', 'Video calls', 'Multiple devices'],
        recommendedUsers: '2-4 people'
      }
    },
    {
      name: 'NBN 100/40 Premium',
      description: 'Fast speeds for households with high internet usage. Great for gaming and 4K streaming.',
      productType: ProductType.NBN,
      price: 99.00,
      stock: 999,
      active: true,
      splynxTariffId: 5, // Link Lite
      supplierPlanId: 'leaptel_nbn_100_40',
      metadata: {
        downloadSpeed: 100,
        uploadSpeed: 40,
        technology: ['FTTP', 'FTTC', 'HFC'],
        dataAllowance: 'Unlimited',
        typicalEveningSpeed: '100 Mbps',
        staticIPAvailable: true,
        staticIPPrice: 10.00,
        features: [
          'Unlimited data',
          'No lock-in contract',
          'Australian support',
          '4K streaming ready',
          'Static IP available (+$10/month)',
          'Priority support',
          '30-day money back guarantee'
        ],
        suitableFor: ['4K streaming', 'Competitive gaming', 'Large file uploads', 'Smart home', 'Multiple heavy users'],
        recommendedUsers: '4-6 people',
        popular: true
      }
    },
    {
      name: 'NBN 250/100 Business',
      description: 'Ultra-fast speeds for power users, businesses, and content creators.',
      productType: ProductType.NBN,
      price: 149.00,
      stock: 999,
      active: true,
      splynxTariffId: 6,
      supplierPlanId: 'leaptel_nbn_250_100',
      metadata: {
        downloadSpeed: 250,
        uploadSpeed: 100,
        technology: ['FTTP'],
        dataAllowance: 'Unlimited',
        typicalEveningSpeed: '250 Mbps',
        staticIPAvailable: true,
        staticIPPrice: 10.00,
        businessGrade: true,
        features: [
          'Unlimited data',
          'Business-grade reliability',
          'Static IP included',
          'Priority support',
          'SLA guarantee',
          'Australian support',
          'Multiple 4K streams',
          'Fast file transfers'
        ],
        suitableFor: ['Home office', 'Content creation', 'Video editing', 'Large teams', 'Multiple 4K streams'],
        recommendedUsers: '6+ people or small business',
        requiresFTTP: true
      }
    },
    {
      name: 'NBN 1000/50 Ultrafast',
      description: 'Gigabit speeds for maximum performance. The fastest NBN available.',
      productType: ProductType.NBN,
      price: 199.00,
      stock: 999,
      active: true,
      splynxTariffId: 7,
      supplierPlanId: 'leaptel_nbn_1000_50',
      metadata: {
        downloadSpeed: 1000,
        uploadSpeed: 50,
        technology: ['FTTP'],
        dataAllowance: 'Unlimited',
        typicalEveningSpeed: '250 Mbps (up to 1000 Mbps off-peak)',
        staticIPAvailable: true,
        staticIPPrice: 0, // Included
        businessGrade: true,
        features: [
          'Unlimited data',
          'Gigabit download speeds',
          'Static IP included',
          'Business SLA',
          '24/7 priority support',
          'Future-proof speeds',
          'Maximum performance'
        ],
        suitableFor: ['Power users', 'Large businesses', 'Data centers', 'Maximum performance needs'],
        recommendedUsers: 'Power users or medium business',
        requiresFTTP: true,
        premium: true
      }
    }
  ];

  for (const product of nbnProducts) {
    const created = await prisma.product.create({
      data: product
    });
    console.log(`  ✅ Created: ${created.name}`);
  }

  console.log(`✅ ${nbnProducts.length} NBN products seeded\n`);

  // ============================================
  // MOBILE PRODUCTS
  // ============================================
  console.log('📱 Seeding Mobile products...');

  const mobileProducts = [
    {
      name: 'Mobile 10GB Plan',
      description: 'Perfect for light mobile users. Great for staying connected on the go.',
      productType: ProductType.MOBILE,
      price: 19.00,
      stock: 999,
      active: true,
      splynxTariffId: 10,
      supplierPlanId: 'optus_10gb_plan',
      metadata: {
        dataAllowance: '10GB',
        callsUnlimited: true,
        smsUnlimited: true,
        mmsUnlimited: true,
        network: 'Optus 4G/5G',
        internationalCalls: false,
        hotspotEnabled: true,
        features: [
          '10GB data',
          'Unlimited standard calls',
          'Unlimited SMS/MMS',
          'Optus 4G/5G network',
          'Data rollover',
          'No lock-in contract'
        ],
        suitableFor: ['Light users', 'Backup phone', 'Kids phone']
      }
    },
    {
      name: 'Mobile 20GB Plan',
      description: 'Our most popular plan. Perfect for regular mobile users.',
      productType: ProductType.MOBILE,
      price: 29.00,
      stock: 999,
      active: true,
      splynxTariffId: 11,
      supplierPlanId: 'optus_20gb_plan',
      metadata: {
        dataAllowance: '20GB',
        callsUnlimited: true,
        smsUnlimited: true,
        mmsUnlimited: true,
        network: 'Optus 4G/5G',
        internationalCalls: '100 minutes to 20 countries',
        hotspotEnabled: true,
        features: [
          '20GB data',
          'Unlimited standard calls',
          'Unlimited SMS/MMS',
          '100 mins international calls',
          'Optus 4G/5G network',
          'Data rollover',
          'No lock-in contract'
        ],
        suitableFor: ['Regular users', 'Social media', 'Streaming', 'General browsing'],
        popular: true
      }
    },
    {
      name: 'Mobile 40GB Plan',
      description: 'For heavy mobile users who need plenty of data.',
      productType: ProductType.MOBILE,
      price: 45.00,
      stock: 999,
      active: true,
      splynxTariffId: 12,
      supplierPlanId: 'optus_40gb_plan',
      metadata: {
        dataAllowance: '40GB',
        callsUnlimited: true,
        smsUnlimited: true,
        mmsUnlimited: true,
        network: 'Optus 4G/5G',
        internationalCalls: '200 minutes to 20 countries',
        hotspotEnabled: true,
        dataSharing: true,
        features: [
          '40GB data',
          'Unlimited standard calls',
          'Unlimited SMS/MMS',
          '200 mins international calls',
          'Optus 4G/5G network',
          'Data sharing available',
          'Data rollover',
          'No lock-in contract'
        ],
        suitableFor: ['Heavy users', 'Video streaming', 'Hotspot usage', 'Business use']
      }
    },
    {
      name: 'Mobile Unlimited Plan',
      description: 'Truly unlimited data. Never worry about running out again.',
      productType: ProductType.MOBILE,
      price: 69.00,
      stock: 999,
      active: true,
      splynxTariffId: 13,
      supplierPlanId: 'optus_unlimited_plan',
      metadata: {
        dataAllowance: 'Unlimited',
        callsUnlimited: true,
        smsUnlimited: true,
        mmsUnlimited: true,
        network: 'Optus 4G/5G',
        internationalCalls: 'Unlimited to 35 countries',
        hotspotEnabled: true,
        dataSharing: true,
        features: [
          'Unlimited data (no throttling)',
          'Unlimited standard calls',
          'Unlimited SMS/MMS',
          'Unlimited international calls to 35 countries',
          'Optus 4G/5G network',
          'Data sharing available',
          'Premium support',
          'No lock-in contract'
        ],
        suitableFor: ['Maximum usage', 'Always connected', 'Business critical', 'Content creators'],
        premium: true
      }
    }
  ];

  for (const product of mobileProducts) {
    const created = await prisma.product.create({
      data: product
    });
    console.log(`  ✅ Created: ${created.name}`);
  }

  console.log(`✅ ${mobileProducts.length} Mobile products seeded\n`);

  // ============================================
  // CLOUDTALK (VoIP) PRODUCTS
  // ============================================
  console.log('☎️  Seeding CloudTalk products...');

  const cloudTalkProducts = [
    {
      name: 'CloudTalk Basic',
      description: 'Essential VoIP phone system for small businesses and solopreneurs.',
      productType: ProductType.CLOUDTALK,
      price: 49.00,
      stock: 999,
      active: true,
      splynxTariffId: 15,
      supplierPlanId: 'thirdlane_basic_1user',
      metadata: {
        users: 1,
        extensions: 1,
        callRecording: true,
        voicemail: true,
        callForwarding: true,
        musicOnHold: true,
        ivr: false,
        callQueues: false,
        analytics: false,
        mobileApp: true,
        features: [
          '1 user included',
          'Call recording',
          'Voicemail to email',
          'Call forwarding',
          'Music on hold',
          'Mobile app',
          'Web portal',
          'Australian numbers'
        ],
        suitableFor: ['Solopreneurs', 'Small business', 'Remote workers'],
        setupFee: 99.00
      }
    },
    {
      name: 'CloudTalk Business',
      description: 'Professional phone system with advanced features for growing businesses.',
      productType: ProductType.CLOUDTALK,
      price: 199.00,
      stock: 999,
      active: true,
      splynxTariffId: 16,
      supplierPlanId: 'thirdlane_business_5users',
      metadata: {
        users: 5,
        extensions: 10,
        callRecording: true,
        voicemail: true,
        callForwarding: true,
        musicOnHold: true,
        ivr: true,
        callQueues: true,
        analytics: true,
        mobileApp: true,
        crmIntegration: true,
        features: [
          '5 users included',
          '10 extensions',
          'Advanced call routing (IVR)',
          'Call queues',
          'Call recording',
          'Analytics dashboard',
          'CRM integration',
          'Mobile & desktop apps',
          'Voicemail to email',
          'Conference calling',
          'Hold music',
          'Australian numbers'
        ],
        suitableFor: ['Small to medium business', 'Customer support teams', 'Sales teams'],
        setupFee: 199.00,
        additionalUser: 35.00,
        popular: true
      }
    },
    {
      name: 'CloudTalk Enterprise',
      description: 'Complete business phone solution with unlimited users and advanced features.',
      productType: ProductType.CLOUDTALK,
      price: 499.00,
      stock: 999,
      active: true,
      splynxTariffId: 17,
      supplierPlanId: 'thirdlane_enterprise_unlimited',
      metadata: {
        users: 'Unlimited',
        extensions: 'Unlimited',
        callRecording: true,
        voicemail: true,
        callForwarding: true,
        musicOnHold: true,
        ivr: true,
        callQueues: true,
        analytics: true,
        advancedAnalytics: true,
        mobileApp: true,
        crmIntegration: true,
        apiAccess: true,
        dedicatedSupport: true,
        features: [
          'Unlimited users',
          'Unlimited extensions',
          'Advanced IVR',
          'Smart call routing',
          'Call recording',
          'Advanced analytics & reporting',
          'CRM integration',
          'API access',
          'Mobile & desktop apps',
          'Video conferencing',
          'Dedicated account manager',
          '24/7 priority support',
          'SLA guarantee',
          'Custom integrations'
        ],
        suitableFor: ['Large businesses', 'Call centers', 'Enterprise organizations'],
        setupFee: 499.00,
        premium: true
      }
    }
  ];

  for (const product of cloudTalkProducts) {
    const created = await prisma.product.create({
      data: product
    });
    console.log(`  ✅ Created: ${created.name}`);
  }

  console.log(`✅ ${cloudTalkProducts.length} CloudTalk products seeded\n`);

  // ============================================
  // IT SERVICES PRODUCTS
  // ============================================
  console.log('💻 Seeding IT Services products...');

  const itServicesProducts = [
    {
      name: 'IT Support - Basic',
      description: 'Essential IT support for small businesses. Get help when you need it.',
      productType: ProductType.IT_SERVICES,
      price: 149.00,
      stock: 999,
      active: true,
      splynxTariffId: 20,
      supplierPlanId: 'it_support_basic',
      metadata: {
        supportHours: 'Business hours (9am-5pm AEST)',
        responseTime: '4 hours',
        supportChannels: ['Email', 'Phone'],
        remoteSupport: true,
        onsiteSupport: false,
        includedHours: 2,
        additionalHourRate: 120.00,
        features: [
          '2 hours support per month',
          'Business hours support',
          'Email & phone support',
          'Remote assistance',
          '4 hour response time',
          'Basic troubleshooting',
          'Software installation help'
        ],
        suitableFor: ['Small businesses', 'Startups', 'Light IT needs']
      }
    },
    {
      name: 'IT Support - Professional',
      description: 'Comprehensive IT support with faster response times and more hours.',
      productType: ProductType.IT_SERVICES,
      price: 399.00,
      stock: 999,
      active: true,
      splynxTariffId: 21,
      supplierPlanId: 'it_support_professional',
      metadata: {
        supportHours: 'Extended hours (8am-8pm AEST)',
        responseTime: '2 hours',
        supportChannels: ['Email', 'Phone', 'Chat'],
        remoteSupport: true,
        onsiteSupport: true,
        onsiteVisits: 1,
        includedHours: 5,
        additionalHourRate: 100.00,
        features: [
          '5 hours support per month',
          'Extended support hours',
          'Email, phone & chat support',
          'Remote & onsite support',
          '1 onsite visit included',
          '2 hour response time',
          'Proactive monitoring',
          'Security updates',
          'Backup management',
          'Network management'
        ],
        suitableFor: ['Growing businesses', 'Multiple locations', 'Regular IT needs'],
        popular: true
      }
    },
    {
      name: 'IT Support - Enterprise',
      description: 'Premium IT support with 24/7 availability and dedicated account management.',
      productType: ProductType.IT_SERVICES,
      price: 999.00,
      stock: 999,
      active: true,
      splynxTariffId: 22,
      supplierPlanId: 'it_support_enterprise',
      metadata: {
        supportHours: '24/7/365',
        responseTime: '30 minutes',
        supportChannels: ['Email', 'Phone', 'Chat', 'Direct access'],
        remoteSupport: true,
        onsiteSupport: true,
        onsiteVisits: 4,
        includedHours: 15,
        additionalHourRate: 80.00,
        dedicatedEngineer: true,
        features: [
          '15 hours support per month',
          '24/7/365 availability',
          'All support channels',
          'Dedicated account manager',
          '4 onsite visits included',
          '30 minute response time',
          'Proactive monitoring',
          'Security management',
          'Backup & disaster recovery',
          'Network management',
          'Cloud infrastructure',
          'Vendor management',
          'Strategic IT planning'
        ],
        suitableFor: ['Large businesses', 'Critical systems', 'Maximum uptime requirements'],
        premium: true
      }
    },
    {
      name: 'Website Hosting - Basic',
      description: 'Reliable website hosting for small business websites.',
      productType: ProductType.IT_SERVICES,
      price: 29.00,
      stock: 999,
      active: true,
      splynxTariffId: 25,
      supplierPlanId: 'hosting_basic',
      metadata: {
        storage: '10GB SSD',
        bandwidth: '100GB',
        websites: 1,
        emailAccounts: 5,
        ssl: true,
        backup: 'Weekly',
        features: [
          '10GB SSD storage',
          '100GB bandwidth',
          '1 website',
          '5 email accounts',
          'Free SSL certificate',
          'Weekly backups',
          'WordPress ready',
          '99.9% uptime guarantee'
        ],
        suitableFor: ['Small websites', 'Personal sites', 'Portfolio sites']
      }
    },
    {
      name: 'Website Hosting - Business',
      description: 'High-performance hosting for business websites with enhanced features.',
      productType: ProductType.IT_SERVICES,
      price: 79.00,
      stock: 999,
      active: true,
      splynxTariffId: 26,
      supplierPlanId: 'hosting_business',
      metadata: {
        storage: '50GB SSD',
        bandwidth: 'Unlimited',
        websites: 5,
        emailAccounts: 'Unlimited',
        ssl: true,
        backup: 'Daily',
        cdn: true,
        features: [
          '50GB SSD storage',
          'Unlimited bandwidth',
          '5 websites',
          'Unlimited email accounts',
          'Free SSL certificate',
          'Daily backups',
          'CDN included',
          'WordPress optimization',
          'Staging environment',
          '99.95% uptime guarantee',
          'Priority support'
        ],
        suitableFor: ['Business websites', 'E-commerce', 'High-traffic sites'],
        popular: true
      }
    }
  ];

  for (const product of itServicesProducts) {
    const created = await prisma.product.create({
      data: product
    });
    console.log(`  ✅ Created: ${created.name}`);
  }

  console.log(`✅ ${itServicesProducts.length} IT Services products seeded\n`);

  // ============================================
  // SUMMARY
  // ============================================
  const totalProducts = nbnProducts.length + mobileProducts.length + cloudTalkProducts.length + itServicesProducts.length;

  console.log('📊 Seed Summary:');
  console.log(`  📡 NBN Products: ${nbnProducts.length}`);
  console.log(`  📱 Mobile Products: ${mobileProducts.length}`);
  console.log(`  ☎️  CloudTalk Products: ${cloudTalkProducts.length}`);
  console.log(`  💻 IT Services Products: ${itServicesProducts.length}`);
  console.log(`  ✅ Total Products: ${totalProducts}\n`);

  console.log('🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
