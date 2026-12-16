export interface RegisterCredentials {
    username: string
    email: string
    password: string
}

export interface RegisterResponse {
    message: string
}

export interface LoginCredentials {
    email: string
    password: string
}

export interface LoginResponse {
    message: string
    userId: string
    role: 'user' | 'admin'
}

export interface RefreshResponse {
    accessToken: string
    userId: string
    role: 'user' | 'admin'
}
