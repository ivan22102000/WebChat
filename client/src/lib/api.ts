// client/src/lib/api.ts

export interface Product {
  id: string;
  name: string;
  description: string;
  price: string;
  image: string;
  categoryId: string;
  stock: number;
  createdAt: string;
}

const API = import.meta.env.VITE_API_URL as string;

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API}/${path}`, opts);
  if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
  return res.json();
}

export function fetchProductos(): Promise<Product[]> {
  return request<Product[]>("products");
}
