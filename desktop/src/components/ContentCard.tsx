import Card from './Card'
import { useEffect, useState } from 'react';
import './css/ContentCard.css'

interface Product {
    id: string;
    product_name: string;
    product_price: string | number;
  product_img: string;
  product_link: string;
}

function ContentCard({type, name} : {type: string, name: string}) {
    return <ContentCardSection key={type} type={type} name={name} />;
}

function ContentCardSection({type, name} : {type: string, name: string}) {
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
      ) : data.map((item: Product) => (
        <Card key={item.id} data={item}/>
      ))}
    </div>
    </>
  );
}

export default ContentCard;