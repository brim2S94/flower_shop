export interface Category {
    id: string
    category_name: string
}

export interface Product {
    product_id: string
    product_name: string
    product_description: string
    product_image: string
    category_id: Category['id']
    category?: Pick<Category, 'category_name'>
    price: number
}

export type ProductUpdate = Pick<Product, 'product_name' | 'product_description' | 'price'> & {
    category_id: number
}

export interface User {
    user_id: string
    username: string
    email: string
    password: string
    role: 'user' | 'admin'
}

export interface Order {
    id: string
    status: 'placed' | 'cart'
    createdAt: string
    total_price: number | string
}

export interface OrderItem {
    order_id: string
    product_id: string
    quantity: number
}

export interface OrderDetails extends Order {
    items: (OrderItem & {
        product: {
            product_name: string
            product_image?: string | null
        }
    })[]
}

export interface AdminOrder extends OrderDetails {
    user_id: string
    user: Pick<User, 'username'>
}
