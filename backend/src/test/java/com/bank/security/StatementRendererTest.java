package com.bank.security;

import static org.assertj.core.api.Assertions.assertThat;
import com.bank.service.StatementRenderer;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class StatementRendererTest {
    private final StatementRenderer renderer = new StatementRenderer();

    @Test
    void csvQuotesValuesAndNeutralizesSpreadsheetFormulas() {
        var csv = new String(renderer.csv(List.of(Map.of("reference", "=1+1", "createdAt", "2026-12-30T10:00:00Z", "type", "DEPOSIT", "direction", "CREDIT", "amount", "10.00", "balanceAfter", "10.00", "description", "A, \"B\""))));
        assertThat(csv).contains("\"'=1+1\"").contains("\"A, \"\"B\"\"\"");
    }

    @Test
    void pdfBuildsOnePagePerSeventyRows() {
        var rows = java.util.stream.IntStream.range(0, 140)
                .mapToObj(i -> Map.<String, Object>of("reference", "T" + i, "createdAt", "2026-12-30", "type", "DEPOSIT", "direction", "CREDIT", "amount", "1.00", "balanceAfter", "1.00"))
                .toList();
        var pdf = new String(renderer.pdf(rows), java.nio.charset.StandardCharsets.US_ASCII);
        assertThat(pdf).startsWith("%PDF-1.4").contains("/Count 3").contains("startxref").endsWith("%%EOF");
    }
}
