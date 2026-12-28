import './css/Card.css'
import { isTauri } from '@tauri-apps/api/core';
import { openUrl } from '@tauri-apps/plugin-opener';
import { normalizePriceText, normalizeProductText } from '../utils/NormalizeNames';


interface Product {
    id: string;
    product_name: string;
    product_price: string | number;
    product_img: string;
    product_link: string;
    product_old_price?: string;
}

function Card({data} : {data: Product}) {
  const productName = normalizeProductText(data.product_name);
  const productPrice = normalizePriceText(data.product_price);
  const productOldPrice = normalizePriceText(data.product_old_price);

  function openProduct() {
    const url = `https://www.pccomponentes.com/${data.product_link.replace(/^\/+/, '')}`;
    if (isTauri()) {
      void openUrl(url).catch(error => console.error('Error opening product:', error));
    } else {
      window.open(url, '_blank');
    }
  }

  return (
    <div className="card" onClick={openProduct}>
      <div className="card_img">
        <img src={data.product_img} alt={productName} />
      </div>
      <p className="card_name">{productName}</p>
      <p className="card_price">{productPrice}</p>
      {productOldPrice && <p className="card_old_price">{productOldPrice}</p>}
    </div>
  );
}

export default Card;