"""
Export Service - Handles generation of PDF and Excel reports.
"""

import io
from fpdf import FPDF
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from datetime import datetime

class DeclarationPDF(FPDF):
    def header(self):
        self.set_font("helvetica", "B", 15)
        self.cell(0, 10, "ClearanceAI - Customs Declaration", border=0, align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font("helvetica", "I", 8)
        self.cell(0, 10, f"Page {self.page_no()}/{{nb}}", align="C")


def generate_declaration_pdf(decl_data: dict) -> bytes:
    """Generate a PDF customs declaration."""
    pdf = DeclarationPDF()
    pdf.add_page()
    pdf.set_font("helvetica", size=10)

    # Basic Info
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Declaration Details", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", size=10)
    pdf.cell(0, 6, f"Declaration ID: {decl_data.get('declaration_id', '')}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, f"Date: {decl_data.get('declaration_date', '')}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, f"Status: {decl_data.get('status', '').upper()}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)

    # Parties
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(95, 10, "Exporter", border=1, new_x="RIGHT")
    pdf.cell(95, 10, "Importer", border=1, new_x="LMARGIN", new_y="NEXT")
    
    pdf.set_font("helvetica", size=10)
    exp = decl_data.get("exporter", {})
    imp = decl_data.get("importer", {})
    
    # Store current Y
    y_before = pdf.get_y()
    
    # Exporter content
    pdf.multi_cell(95, 6, f"Name: {exp.get('name', '')}\nAddress: {exp.get('address', '')}\nCountry: {exp.get('country', '')}", border=1, new_x="RIGHT")
    y_after_exp = pdf.get_y()
    
    # Reset to print Importer
    pdf.set_xy(pdf.get_x(), y_before)
    
    # Importer content
    pdf.multi_cell(95, 6, f"Name: {imp.get('name', '')}\nAddress: {imp.get('address', '')}\nCountry: {imp.get('country', '')}", border=1, new_x="LMARGIN", new_y="NEXT")
    
    # Ensure we move to the lowest Y of the two cells
    y_after_imp = pdf.get_y()
    pdf.set_y(max(y_after_exp, y_after_imp))
    pdf.ln(5)

    # Totals
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "Shipment Summary", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", size=10)
    pdf.cell(0, 6, f"Total Value: {decl_data.get('total_value', 0)} {decl_data.get('currency', 'USD')}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, f"Total Weight: {decl_data.get('total_weight_kg', 0)} kg", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, f"Incoterm: {decl_data.get('incoterm', '')}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, f"Origin -> Destination: {decl_data.get('origin_country', '')} -> {decl_data.get('destination_country', '')}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, f"Transport Mode: {decl_data.get('transport_mode', '')}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)

    # Items table
    pdf.set_font("helvetica", "B", 10)
    pdf.cell(15, 8, "No.", border=1)
    pdf.cell(100, 8, "Description", border=1)
    pdf.cell(20, 8, "Qty", border=1, align="R")
    pdf.cell(25, 8, "Unit Value", border=1, align="R")
    pdf.cell(30, 8, "Total Value", border=1, align="R", new_x="LMARGIN", new_y="NEXT")
    
    pdf.set_font("helvetica", size=9)
    for i, item in enumerate(decl_data.get("items", []), 1):
        pdf.cell(15, 8, str(i), border=1)
        # Handle long descriptions simply by clipping or writing as much as fits
        desc = str(item.get("description", ""))[:50]
        pdf.cell(100, 8, desc, border=1)
        pdf.cell(20, 8, f"{item.get('quantity', 0)} {item.get('unit', '')}", border=1, align="R")
        pdf.cell(25, 8, f"{item.get('unit_price', 0)}", border=1, align="R")
        pdf.cell(30, 8, f"{item.get('total_value', 0)}", border=1, align="R", new_x="LMARGIN", new_y="NEXT")
        
    return bytes(pdf.output())


def generate_duty_excel(duty_data: dict) -> bytes:
    """Generate an Excel spreadsheet for Duty Estimation."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Duty Estimate"

    # Title
    ws["A1"] = f"Duty Estimation Report - {duty_data.get('destination_name', '')}"
    ws["A1"].font = Font(size=14, bold=True)
    ws.merge_cells("A1:H1")
    
    ws["A2"] = f"Currency: {duty_data.get('currency', 'USD')}"
    ws["A3"] = f"Generated On: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
    
    # Headers
    headers = ["Item Description", "HS Code", "Declared Value", "Duty Rate (%)", "Duty Amount", "VAT Rate (%)", "VAT Amount", "Total Landed"]
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=5, column=col_num, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")
        
    # Data Rows
    row = 6
    for item in duty_data.get("items", []):
        ws.cell(row=row, column=1, value=item.get("description", ""))
        ws.cell(row=row, column=2, value=item.get("hs_code", ""))
        ws.cell(row=row, column=3, value=item.get("declared_value", 0))
        ws.cell(row=row, column=4, value=item.get("duty_rate", 0))
        ws.cell(row=row, column=5, value=item.get("duty_amount", 0))
        ws.cell(row=row, column=6, value=item.get("vat_rate", 0))
        ws.cell(row=row, column=7, value=item.get("vat_amount", 0))
        ws.cell(row=row, column=8, value=item.get("total_landed", 0))
        row += 1
        
    # Totals
    row += 1
    ws.cell(row=row, column=7, value="Subtotal Value:").font = Font(bold=True)
    ws.cell(row=row, column=8, value=duty_data.get("subtotal_value", 0)).font = Font(bold=True)
    
    row += 1
    ws.cell(row=row, column=7, value="Total Duty:").font = Font(bold=True)
    ws.cell(row=row, column=8, value=duty_data.get("total_duty", 0)).font = Font(bold=True)
    
    row += 1
    ws.cell(row=row, column=7, value="Total VAT:").font = Font(bold=True)
    ws.cell(row=row, column=8, value=duty_data.get("total_vat", 0)).font = Font(bold=True)
    
    row += 1
    ws.cell(row=row, column=7, value="Total Landed Cost:").font = Font(bold=True)
    ws.cell(row=row, column=8, value=duty_data.get("total_landed_cost", 0)).font = Font(bold=True)
    
    # Adjust column widths
    ws.column_dimensions["A"].width = 40
    for col in ["B", "C", "D", "E", "F", "G", "H"]:
        ws.column_dimensions[col].width = 15

    stream = io.BytesIO()
    wb.save(stream)
    return stream.getvalue()


def generate_audit_excel(audit_history: list) -> bytes:
    """Generate an Excel spreadsheet of the Audit Log history."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Audit History"

    # Title
    ws["A1"] = "ClearanceAI - Audit Log History"
    ws["A1"].font = Font(size=14, bold=True)
    ws.merge_cells("A1:G1")
    
    ws["A2"] = f"Generated On: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
    
    # Headers
    headers = ["Timestamp", "Action", "Category", "User Email", "User Name", "Status", "Entity ID"]
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="10B981", end_color="10B981", fill_type="solid") # Emerald green
    
    for col_num, header in enumerate(headers, 1):
        cell = ws.cell(row=4, column=col_num, value=header)
        cell.font = header_font
        cell.fill = header_fill
        
    # Data Rows
    row = 5
    for item in audit_history:
        ws.cell(row=row, column=1, value=item.get("timestamp", ""))
        ws.cell(row=row, column=2, value=item.get("action", ""))
        ws.cell(row=row, column=3, value=item.get("category", ""))
        ws.cell(row=row, column=4, value=item.get("user_email", ""))
        ws.cell(row=row, column=5, value=item.get("user_name", ""))
        ws.cell(row=row, column=6, value=item.get("status", ""))
        ws.cell(row=row, column=7, value=item.get("entity_id", ""))
        row += 1
        
    # Adjust column widths
    ws.column_dimensions["A"].width = 25
    ws.column_dimensions["B"].width = 25
    ws.column_dimensions["C"].width = 20
    ws.column_dimensions["D"].width = 30
    ws.column_dimensions["E"].width = 20
    ws.column_dimensions["F"].width = 15
    ws.column_dimensions["G"].width = 20

    stream = io.BytesIO()
    wb.save(stream)
    return stream.getvalue()
