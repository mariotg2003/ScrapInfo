from bs4 import BeautifulSoup
from typing import Optional


from src.functions.get_url import get_html_body_with_fallback
from src.functions.format_data import parser_data
from src.functions.read_params import get_info
from src.functions.create_json import write_json
from src.functions.insert_data import insert_data
from src.functions.delete_data import delete_data
from src.functions.send_email import send_email
from src.functions.create_engine import create_engine


if __name__ == "__main__":

    # Crear engine y tabla
    engine, table = create_engine()

    # Borrado de tablas
    delete_data(engine,table)

    # Leer JSON
    params_exe = get_info("pcComponentesData")
    paginas = params_exe["paginas"]
    execution = False

    for element in paginas:

        url = paginas[element]["url"]
        body_html = get_html_body_with_fallback(url, paginas[element].get("url_respaldo", ""))
        dic_objets = parser_data(body_html, element, params_exe)
        if not dic_objets:
            raise ValueError(f"No se encontraron productos para {element}. Revisa la URL y los selectores del HTML.")

        for element_objects in dic_objets:

            element_name = element_objects['name']
            element_link = element_objects['link']
            element_price = element_objects['price']
            element_type = element_objects['type']
            element_img = element_objects['img']
            element_old_price = element_objects['old_price']

            try:
                insert_data(element_name,element_link,element_price,element_type,element_img,element_old_price, engine, table)
                execution = True
            except Exception as e:
                execution = False
                print(f"error al subir los datos {e}")

    if execution : 
        send_email("Exitosa")
        print("OK")
    else:
        send_email("Fallida")
