package com.bank.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class TransactionRepository {
    private final JdbcClient db;
    public TransactionRepository(JdbcClient db) { this.db = db; }

    public record Filter(String type, String direction, BigDecimal minAmount, BigDecimal maxAmount,
                         LocalDateTime from, LocalDateTime to, String sort, String order) {}
    public record Result(List<Map<String, Object>> items, boolean hasNext) {}

    public Result search(long account, int page, int size, Filter f) {
        var sql = new StringBuilder("select id, reference, type, direction, cast(amount as char) amount, cast(balance_after as char) balanceAfter, description, date_format(created_at,'%Y-%m-%dT%H:%i:%sZ') createdAt from transaction_history where account_id=:account");
        if (f.type() != null) sql.append(" and type=:type");
        if (f.direction() != null) sql.append(" and direction=:direction");
        if (f.minAmount() != null) sql.append(" and amount>=:minAmount");
        if (f.maxAmount() != null) sql.append(" and amount<=:maxAmount");
        if (f.from() != null) sql.append(" and created_at>=:fromDate");
        if (f.to() != null) sql.append(" and created_at<:toDate");
        String sort = switch (f.sort()) {
            case "amount" -> "amount";
            case "type" -> "type";
            case "reference" -> "reference";
            default -> "created_at";
        };
        sql.append(" order by ").append(sort).append(' ').append(f.order()).append(", id ").append(f.order()).append(" limit :limit offset :offset");
        var query = db.sql(sql.toString()).param("account", account).param("limit", size + 1).param("offset", (long) page * size);
        if (f.type() != null) query = query.param("type", f.type());
        if (f.direction() != null) query = query.param("direction", f.direction());
        if (f.minAmount() != null) query = query.param("minAmount", f.minAmount());
        if (f.maxAmount() != null) query = query.param("maxAmount", f.maxAmount());
        if (f.from() != null) query = query.param("fromDate", f.from());
        if (f.to() != null) query = query.param("toDate", f.to());
        var rows = query.query().listOfRows();
        boolean hasNext = rows.size() > size;
        return new Result(hasNext ? rows.subList(0, size) : rows, hasNext);
    }
    public Optional<Map<String, Object>> detail(long account, String ref) {
        return db.sql("select id, reference, type, direction, cast(amount as char) amount, cast(balance_after as char) balanceAfter, description, date_format(created_at,'%Y-%m-%dT%H:%i:%sZ') createdAt, reversal_of reversalOf from transaction_history where account_id=? and reference=?")
                .params(account, ref).query().listOfRows().stream().findFirst();
    }
}
