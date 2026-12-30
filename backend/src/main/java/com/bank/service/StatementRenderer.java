package com.bank.service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class StatementRenderer {
    public byte[] csv(List<Map<String, Object>> rows) {
        var out = new StringBuilder("\uFEFFReference,Date,Type,Direction,Amount,Balance after,Description\r\n");
        for (var row : rows) out.append(csvCell(row.get("reference"))).append(',')
                .append(csvCell(row.get("createdAt"))).append(',').append(csvCell(row.get("type"))).append(',')
                .append(csvCell(row.get("direction"))).append(',').append(csvCell(row.get("amount"))).append(',')
                .append(csvCell(row.get("balanceAfter"))).append(',').append(csvCell(row.get("description"))).append("\r\n");
        return out.toString().getBytes(StandardCharsets.UTF_8);
    }
    private String csvCell(Object value) {
        var s = value == null ? "" : value.toString();
        if (!s.isEmpty() && "=+-@".indexOf(s.charAt(0)) >= 0) s = "'" + s;
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }
    public byte[] pdf(List<Map<String, Object>> rows) {
        var lines = new java.util.ArrayList<String>();
        lines.add("ONLINE BANKING - ACCOUNT STATEMENT (EDUCATIONAL SIMULATION)");
        lines.add("Reference | Date | Type | Direction | Amount | Balance after");
        for (var r : rows) lines.add(String.join(" | ", clean(r.get("reference")), clean(r.get("createdAt")), clean(r.get("type")), clean(r.get("direction")), clean(r.get("amount")), clean(r.get("balanceAfter"))));
        var pages = new java.util.ArrayList<List<String>>();
        for (int start = 0; start < lines.size(); start += 70) pages.add(lines.subList(start, Math.min(start + 70, lines.size())));
        var objects = new java.util.ArrayList<String>();
        objects.add("<< /Type /Catalog /Pages 2 0 R >>");
        var kids = new StringBuilder();
        for (int i = 0; i < pages.size(); i++) kids.append(4 + i * 2).append(" 0 R ");
        objects.add("<< /Type /Pages /Kids [" + kids + "] /Count " + pages.size() + " >>");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");
        for (int i = 0; i < pages.size(); i++) {
            var content = new StringBuilder("BT /F1 8 Tf 36 806 Td 10 TL\n");
            for (var line : pages.get(i)) content.append('(').append(escape(line)).append(") Tj T*\n");
            content.append("ET");
            objects.add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents " + (5 + i * 2) + " 0 R >>");
            objects.add("<< /Length " + content.toString().getBytes(StandardCharsets.US_ASCII).length + " >>\nstream\n" + content + "\nendstream");
        }
        var pdf = new StringBuilder("%PDF-1.4\n");
        var offsets = new java.util.ArrayList<Integer>();
        for (int i = 0; i < objects.size(); i++) {
            offsets.add(pdf.toString().getBytes(StandardCharsets.US_ASCII).length);
            pdf.append(i + 1).append(" 0 obj\n").append(objects.get(i)).append("\nendobj\n");
        }
        int xref = pdf.toString().getBytes(StandardCharsets.US_ASCII).length;
        pdf.append("xref\n0 ").append(objects.size() + 1).append("\n0000000000 65535 f \n");
        for (int offset : offsets) pdf.append(String.format(java.util.Locale.ROOT, "%010d 00000 n \n", offset));
        pdf.append("trailer\n<< /Size ").append(objects.size() + 1).append(" /Root 1 0 R >>\nstartxref\n").append(xref).append("\n%%EOF");
        return pdf.toString().getBytes(StandardCharsets.US_ASCII);
    }
    private String clean(Object value) { return (value == null ? "" : value.toString()).replaceAll("[^ -~]", "?"); }
    private String escape(String value) { return clean(value).replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)"); }
}
