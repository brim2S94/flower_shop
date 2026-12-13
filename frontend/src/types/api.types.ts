export interface Product {
    product_id: string
    product_name: string
    product_description: string
    product_image: string
    price: number
    category_id: string
}

export interface Category {
    category_id: string
    category_name: string
}
