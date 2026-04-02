export interface CartItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
}
export interface Order {
    id: string;
    customerId: string;
    items: CartItem[];
    total: number;
    status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
    createdAt: Date;
    updatedAt?: Date;
}
export interface Customer {
    id: string;
    name: string;
    email: string;
    createdAt: Date;
}
//# sourceMappingURL=index.d.ts.map