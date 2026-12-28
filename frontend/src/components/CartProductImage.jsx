import ProductPhoto from '../../../shared/ProductPhoto.jsx'
import { useProductImages } from '../context/ProductImageContext'

export default function CartProductImage({ item }) {
  const { productImages } = useProductImages()
  return <ProductPhoto product={item} images={productImages} className="h-full w-full object-contain" />
}
