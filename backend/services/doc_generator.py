"""
Document Generator - Customs Declaration Builder
Generates standardized customs declarations and supporting documents.
Outputs structured JSON suitable for broker integration.
"""

import uuid
from datetime import datetime
from models.schemas import Declaration, ExtractedDocument, HSCodeResult


def generate_declaration(
    doc: ExtractedDocument,
    hs_results: list[HSCodeResult] | None = None,
    destination_country: str = "",
    transport_mode: str = "SEA"
) -> Declaration:
    """
    Generate a complete customs declaration from extracted document data.
    Merges OCR-extracted data with HS classification results.
    """
    declaration_id = f"DEC-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:8].upper()}"
    
    # Build item list with HS codes
    items = []
    for i, item in enumerate(doc.items):
        item_dict = {
            "item_number": item.item_number,
            "description": item.description,
            "quantity": item.quantity,
            "unit": item.unit,
            "unit_value": item.unit_value,
            "total_value": item.total_value,
            "weight_kg": item.weight_kg,
            "origin_country": item.origin_country,
            "material": item.material,
            "currency": item.currency,
        }
        
        # Add HS code if classification results available
        if hs_results and i < len(hs_results):
            result = hs_results[i]
            if result.suggestions:
                top = result.suggestions[0]
                item_dict["hs_code"] = top.code
                item_dict["hs_description"] = top.description
                item_dict["hs_confidence"] = top.confidence
                item_dict["hs_chapter"] = top.chapter
                item_dict["hs_needs_review"] = result.needs_review
        
        items.append(item_dict)
    
    # Build party info
    exporter = {
        "name": doc.exporter_name,
        "address": doc.exporter_address,
        "country": doc.exporter_country
    }
    
    importer = {
        "name": doc.importer_name,
        "address": doc.importer_address,
        "country": doc.importer_country
    }
    
    # Standard customs declarations
    declarations = [
        "I hereby declare that the information provided in this declaration is true and correct.",
        "The goods described herein are accurately classified under the Harmonized System.",
        "All values stated are the actual transaction values of the goods.",
        "The country of origin stated for each item is accurate and supported by appropriate documentation.",
        "I understand that false or misleading declarations may result in penalties, seizure of goods, or criminal prosecution."
    ]
    
    dest = destination_country or doc.importer_country
    
    declaration = Declaration(
        declaration_id=declaration_id,
        declaration_date=datetime.now().strftime("%Y-%m-%d"),
        exporter=exporter,
        importer=importer,
        items=items,
        total_value=doc.total_value,
        total_weight_kg=doc.total_weight_kg,
        total_packages=len(doc.items),
        incoterm=doc.incoterm,
        currency=doc.currency,
        origin_country=doc.exporter_country,
        destination_country=dest,
        transport_mode=transport_mode,
        declarations=declarations,
        status="draft"
    )
    
    return declaration


def declaration_to_xml(declaration: Declaration) -> str:
    """
    Convert declaration to XML format for customs electronic filing.
    """
    xml_lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<CustomsDeclaration xmlns="urn:customs:declaration:v1">',
        f'  <DeclarationID>{declaration.declaration_id}</DeclarationID>',
        f'  <DeclarationDate>{declaration.declaration_date}</DeclarationDate>',
        f'  <Status>{declaration.status}</Status>',
        '  <Exporter>',
        f'    <Name>{declaration.exporter.get("name", "")}</Name>',
        f'    <Address>{declaration.exporter.get("address", "")}</Address>',
        f'    <Country>{declaration.exporter.get("country", "")}</Country>',
        '  </Exporter>',
        '  <Importer>',
        f'    <Name>{declaration.importer.get("name", "")}</Name>',
        f'    <Address>{declaration.importer.get("address", "")}</Address>',
        f'    <Country>{declaration.importer.get("country", "")}</Country>',
        '  </Importer>',
        f'  <Incoterm>{declaration.incoterm}</Incoterm>',
        f'  <Currency>{declaration.currency}</Currency>',
        f'  <TransportMode>{declaration.transport_mode}</TransportMode>',
        '  <Items>',
    ]
    
    for item in declaration.items:
        xml_lines.extend([
            '    <Item>',
            f'      <ItemNumber>{item.get("item_number", "")}</ItemNumber>',
            f'      <Description>{item.get("description", "")}</Description>',
            f'      <HSCode>{item.get("hs_code", "")}</HSCode>',
            f'      <Quantity>{item.get("quantity", 0)}</Quantity>',
            f'      <Unit>{item.get("unit", "")}</Unit>',
            f'      <UnitValue>{item.get("unit_value", 0)}</UnitValue>',
            f'      <TotalValue>{item.get("total_value", 0)}</TotalValue>',
            f'      <WeightKG>{item.get("weight_kg", 0)}</WeightKG>',
            f'      <OriginCountry>{item.get("origin_country", "")}</OriginCountry>',
            '    </Item>',
        ])
    
    xml_lines.extend([
        '  </Items>',
        f'  <TotalValue>{declaration.total_value}</TotalValue>',
        f'  <TotalWeightKG>{declaration.total_weight_kg}</TotalWeightKG>',
        f'  <TotalPackages>{declaration.total_packages}</TotalPackages>',
        '  <Declarations>',
    ])
    
    for decl_text in declaration.declarations:
        xml_lines.append(f'    <Declaration>{decl_text}</Declaration>')
    
    xml_lines.extend([
        '  </Declarations>',
        '</CustomsDeclaration>'
    ])
    
    return '\n'.join(xml_lines)
