import Papa from "papaparse";
import { format } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";

export interface ExportColumn {
  key: string;
  label: string;
  width?: number;
}

export interface ExportOptions {
  filename: string;
  title: string;
  columns: ExportColumn[];
  data: any[];
  orientation?: "portrait" | "landscape";
  pageSize?: "a4" | "letter";
}

export class ExportService {
  static exportToCSV(options: ExportOptions): void {
    try {
      // Prepare data for CSV export
      const csvData = options.data.map((row) => {
        const csvRow: any = {};
        options.columns.forEach((col) => {
          csvRow[col.label] = row[col.key] || "";
        });
        return csvRow;
      });

      // Convert to CSV
      const csv = Papa.unparse(csvData);

      // Create and download file
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);

      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `${options.filename}_${format(new Date(), "yyyy-MM-dd")}.csv`
      );
      link.style.visibility = "hidden";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log("CSV export completed successfully");
    } catch (error) {
      console.error("CSV export failed:", error);
      alert("Failed to export CSV. Please try again.");
    }
  }

  static exportToPDF(options: ExportOptions): void {
    try {
      // Create new PDF document
      const doc = new jsPDF({
        orientation: options.orientation || "portrait",
        unit: "mm",
        format: options.pageSize || "a4",
      });

      // Add title
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text(options.title, 14, 22);

      // Add export date
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(
        `Generated on: ${format(new Date(), "MMMM dd, yyyy HH:mm")}`,
        14,
        30
      );

      // Prepare table data
      const tableColumns = options.columns.map((col) => col.label);
      const tableRows = options.data.map((row) =>
        options.columns.map((col) => {
          const value = row[col.key];
          if (value === null || value === undefined) return "";
          if (typeof value === "number") return value.toLocaleString();
          return String(value);
        })
      );

      // Add table using autoTable
      autoTable(doc, {
        head: [tableColumns],
        body: tableRows,
        startY: 35,
        styles: {
          fontSize: 8,
          cellPadding: 2,
        },
        headStyles: {
          fillColor: [59, 130, 246], // Blue color
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252], // Light gray
        },
        columnStyles: options.columns.reduce((acc, col, index) => {
          if (col.width) {
            acc[index] = { cellWidth: col.width };
          }
          return acc;
        }, {} as any),
        margin: { top: 35, right: 14, bottom: 20, left: 14 },
      });

      // Add footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text(
          `Page ${i} of ${pageCount}`,
          doc.internal.pageSize.width - 30,
          doc.internal.pageSize.height - 10
        );
      }

      // Save the PDF
      doc.save(`${options.filename}_${format(new Date(), "yyyy-MM-dd")}.pdf`);

      console.log("PDF export completed successfully");
    } catch (error) {
      console.error("PDF export failed:", error);
      alert("Failed to export PDF. Please try again.");
    }
  }

  static async exportStatementPDF(statement: any): Promise<void> {
    try {
      const { jsPDF } = await import('jspdf');
      await import('jspdf-autotable');

      // Create PDF document
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Company header with logo
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(59, 130, 246);
      doc.text('MULTIFARM DAIRY', 20, 25);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Professional Dairy Management Solutions', 20, 32);
      doc.text('Phone: +254 700 000 000 | Email: info@multifarm.co.ke', 20, 37);

      // Company logo placeholder
      doc.setFillColor(59, 130, 246);
      doc.circle(175, 20, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('MF', 172, 23);

      // Statement title
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('CUSTOMER STATEMENT', 20, 55);

      // Customer information
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Customer: ${statement.customer.name}`, 20, 65);
      if (statement.customer.memberId) {
        doc.text(`Member ID: ${statement.customer.memberId}`, 20, 70);
      }
      doc.text(`Phone: ${statement.customer.phone}`, 20, 75);
      doc.text(`Address: ${statement.customer.address}`, 20, 80);

      // Statement period
      doc.text(`Statement Period: ${statement.period.description}`, 120, 65);
      doc.text(`Generated: ${format(new Date(statement.generatedAt), 'MMM dd, yyyy HH:mm')}`, 120, 70);
      doc.text(`Rate per Liter: KSH ${statement.customer.ratePerLiter}`, 120, 75);

      // Summary section
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('ACCOUNT SUMMARY', 20, 95);

      const summaryData = [
        ['Opening Balance', `KSH ${statement.summary.openingBalance.toLocaleString()}`],
        ['Milk Collections', `KSH ${statement.summary.totalMilkValue.toLocaleString()}`],
        ['Payments Received', `KSH ${statement.summary.totalPayments.toLocaleString()}`],
        ['Closing Balance', `KSH ${statement.summary.closingBalance.toLocaleString()}`],
        ['Total Quantity', `${statement.summary.totalQuantity.toFixed(1)}L`],
        ['Average Fat Content', `${statement.summary.avgFatContent.toFixed(1)}%`]
      ];

      (doc as any).autoTable({
        startY: 100,
        head: [['Description', 'Amount']],
        body: summaryData,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246], textColor: 255 },
        styles: { fontSize: 9 },
        columnStyles: { 0: { cellWidth: 80 }, 1: { cellWidth: 40, halign: 'right' } }
      });

      // Transaction details
      const finalY = (doc as any).lastAutoTable.finalY + 10;
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('TRANSACTION DETAILS', 20, finalY);

      const transactionData = statement.records.map((record: any) => [
        format(new Date(record.date), 'MMM dd'),
        record.description,
        record.quantity ? `${record.quantity}L` : '-',
        record.fat ? `${record.fat}%` : '-',
        record.debit > 0 ? `KSH ${record.debit.toLocaleString()}` : '-',
        record.credit > 0 ? `KSH ${record.credit.toLocaleString()}` : '-',
        `KSH ${record.balance.toLocaleString()}`
      ]);

      (doc as any).autoTable({
        startY: finalY + 5,
        head: [['Date', 'Description', 'Qty', 'Fat%', 'Debit', 'Credit', 'Balance']],
        body: transactionData,
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246], textColor: 255 },
        styles: { fontSize: 8 },
        columnStyles: {
          0: { cellWidth: 20 },
          1: { cellWidth: 50 },
          2: { cellWidth: 20, halign: 'center' },
          3: { cellWidth: 15, halign: 'center' },
          4: { cellWidth: 25, halign: 'right' },
          5: { cellWidth: 25, halign: 'right' },
          6: { cellWidth: 30, halign: 'right' }
        }
      });

      // Footer
      const pageHeight = doc.internal.pageSize.height;
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text('This is a computer-generated statement and does not require a signature.', 20, pageHeight - 20);
      doc.text('Generated by MULTIFARM Dairy Management System', 20, pageHeight - 15);

      // Save the PDF
      doc.save(`${statement.customer.name.replace(/\s+/g, '_')}_statement_${statement.period.from}_to_${statement.period.to}.pdf`);
    } catch (error) {
      console.error('Failed to export statement PDF:', error);
      throw error;
    }
  }

  static exportCustomerData(customers: any[]): ExportOptions {
    return {
      filename: "customers_report",
      title: "Customer Report",
      columns: [
        { key: "name", label: "Customer Name", width: 40 },
        { key: "phone", label: "Phone Number", width: 30 },
        { key: "address", label: "Address", width: 50 },
        { key: "ratePerLiter", label: "Rate/Liter (KSH )", width: 25 },
        { key: "status", label: "Status", width: 20 },
        { key: "totalDue", label: "Due Amount (KSH )", width: 25 },
        { key: "joinDate", label: "Join Date", width: 25 },
      ],
      data: customers,
      orientation: "landscape",
    };
  }

  static exportStaffData(staff: any[]): ExportOptions {
    return {
      filename: "staff_report",
      title: "Staff Report",
      columns: [
        { key: "name", label: "Staff Name", width: 35 },
        { key: "phone", label: "Phone Number", width: 30 },
        { key: "role", label: "Role", width: 25 },
        { key: "shift", label: "Shift", width: 20 },
        { key: "salary", label: "Salary (KSH )", width: 25 },
        { key: "status", label: "Status", width: 20 },
        { key: "joinDate", label: "Join Date", width: 25 },
      ],
      data: staff,
      orientation: "landscape",
    };
  }

  static exportMilkRecords(records: any[]): ExportOptions {
    return {
      filename: "milk_records_report",
      title: "Milk Collection Records",
      columns: [
        { key: "date", label: "Date", width: 25 },
        { key: "customerName", label: "Customer", width: 35 },
        { key: "session", label: "Session", width: 20 },
        { key: "quantity", label: "Quantity (L)", width: 25 },
        { key: "fat", label: "Fat %", width: 20 },
        { key: "rate", label: "Rate (KSH )", width: 20 },
        { key: "amount", label: "Amount (KSH )", width: 25 },
      ],
      data: records,
      orientation: "landscape",
    };
  }

  static exportSalesData(sales: any[]): ExportOptions {
    return {
      filename: "sales_report",
      title: "Sales Report",
      columns: [
        { key: "date", label: "Date", width: 25 },
        { key: "customerName", label: "Customer", width: 35 },
        { key: "productType", label: "Product", width: 30 },
        { key: "quantity", label: "Quantity", width: 20 },
        { key: "unit", label: "Unit", width: 15 },
        { key: "pricePerUnit", label: "Price/Unit (KSH )", width: 25 },
        { key: "totalAmount", label: "Total (KSH )", width: 25 },
        { key: "status", label: "Status", width: 20 },
      ],
      data: sales,
      orientation: "landscape",
    };
  }

  static exportPaymentsData(payments: any[]): ExportOptions {
    return {
      filename: "payments_report",
      title: "Payments Report",
      columns: [
        { key: "date", label: "Date", width: 25 },
        { key: "customerName", label: "Customer", width: 35 },
        { key: "amount", label: "Amount (KSH )", width: 25 },
        { key: "method", label: "Method", width: 20 },
        { key: "reference", label: "Reference", width: 30 },
      ],
      data: payments,
      orientation: "portrait",
    };
  }
}

// Export utility functions for easy use in components
export const exportCustomersCSV = (customers: any[]) => {
  const options = ExportService.exportCustomerData(customers);
  ExportService.exportToCSV(options);
};

export const exportCustomersPDF = (customers: any[]) => {
  const options = ExportService.exportCustomerData(customers);
  ExportService.exportToPDF(options);
};

export const exportStaffCSV = (staff: any[]) => {
  const options = ExportService.exportStaffData(staff);
  ExportService.exportToCSV(options);
};

export const exportStaffPDF = (staff: any[]) => {
  const options = ExportService.exportStaffData(staff);
  ExportService.exportToPDF(options);
};

export const exportMilkRecordsCSV = (records: any[]) => {
  const options = ExportService.exportMilkRecords(records);
  ExportService.exportToCSV(options);
};

export const exportMilkRecordsPDF = (records: any[]) => {
  const options = ExportService.exportMilkRecords(records);
  ExportService.exportToPDF(options);
};

export const exportSalesCSV = (sales: any[]) => {
  const options = ExportService.exportSalesData(sales);
  ExportService.exportToCSV(options);
};

export const exportSalesPDF = (sales: any[]) => {
  const options = ExportService.exportSalesData(sales);
  ExportService.exportToPDF(options);
};

export const exportPaymentsCSV = (payments: any[]) => {
  const options = ExportService.exportPaymentsData(payments);
  ExportService.exportToCSV(options);
};

export const exportPaymentsPDF = (payments: any[]) => {
  const options = ExportService.exportPaymentsData(payments);
  ExportService.exportToPDF(options);
};
