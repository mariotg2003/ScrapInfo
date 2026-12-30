import Card from './Card'
import { useEffect, useState } from 'react';
import { normalizePriceText } from '../utils/NormalizeNames';
import './css/ContentCard.css'

export type ProductOrder = 'original' | 'price-asc' | 'price-desc';

interface Product {
    id: string;
    product_name: string;
    product_price: string | number;
  product_img: string;
  product_link: string;
}

function priceValue(value: string | number): number | null {
    if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
    if (typeof value !== 'string') return null;

    const text = normalizePriceText(value).replace(/€/g, '').replace(/\s/g, '');
    const normalized = text.includes(',')
        ? text.replace(/\./g, '').replace(',', '.')
        : text;
    if (!/^\d+(?:\.\d+)?$/.test(normalized)) return null;
    const price = Number(normalized);
    return Number.isFinite(price) ? price : null;
}

function ContentCard({type, name, order = 'original'} : {type: string, name: string, order?: ProductOrder}) {
    return <ContentCardSection key={type} type={type} name={name} order={order} />;
}

function ContentCardSection({type, name, order} : {type: string, name: string, order: ProductOrder}) {
    const [data, setData] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        let active = true;
        fetch(`https://scrapinfo.onrender.com/select/${type}`)
            .then(response => response.json())
            .then(data => {
                if (!active) return;
                // Handle both array response and object with nested array
                if (Array.isArray(data)) {
                    setData(data);
                } else if (data && typeof data === 'object') {
                    // If response is an object, try to find an array property
                    const arrayData = Object.values(data).find(value => Array.isArray(value)) as Product[];
                    setData(arrayData || []);
                } else {
                    setData([]);
                }
            })
            .catch(error => {
                if (!active) return;
                console.error('Error fetching data:', error);
                setData([]);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, [type]);

  const products = order === 'original' ? data : [...data].sort((a, b) => {
    const first = priceValue(a.product_price);
    const second = priceValue(b.product_price);
    if (first === null) return second === null ? 0 : 1;
    if (second === null) return -1;
    return order === 'price-asc' ? first - second : second - first;
  });

  return (
    <>
    <p className="content-card-title">{name}</p>
    <div className="content-card-container" aria-busy={loading}>
      {loading ? (
        <>
          <span className="loading-status" role="status">Cargando {name}...</span>
          {Array.from({ length: 4 }, (_, index) => (
            <div className="card card-skeleton" aria-hidden="true" key={index}>
              <div className="skeleton-shape skeleton-image" />
              <div className="skeleton-text">
                <div className="skeleton-shape skeleton-line" />
                <div className="skeleton-shape skeleton-line skeleton-line-short" />
              </div>
              <div className="skeleton-shape skeleton-price" />
            </div>
          ))}
        </>
      ) : products.map((item: Product) => (
        <Card key={item.id} data={item}/>
      ))}
    </div>
    </>
  );
}

export default ContentCard;