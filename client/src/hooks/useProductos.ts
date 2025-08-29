// client/src/hooks/useProductos.ts
import { useQuery } from "@tanstack/react-query";
import { fetchProductos, type Product } from "../lib/api";

export function useProductos() {
  return useQuery<Product[]>({
    queryKey: ["productos"],
    queryFn: fetchProductos,
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
}
