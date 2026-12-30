package com.bank.repository;

import com.bank.dto.CustomerUpdate;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AdminRepository {
    private final JdbcClient db;

    public AdminRepository(JdbcClient db) { this.db = db; }

    public Map<String, Object> dashboard() {
        return db.sql("""
                select (select count(*) from customers) customers,
                  (select count(*) from accounts where kind='CUSTOMER' and status='ACTIVE') activeAccounts,
                  (select count(*) from accounts where kind='CUSTOMER' and status='BLOCKED') blockedAccounts,
                  (select cast(coalesce(sum(amount),0) as char) from transaction_history where type<>'TRANSFER_IN') volume
                """).query().singleRow();
    }
    public List<Map<String, Object>> search(String q, int page) {
        return db.sql("""
                select distinct c.id, c.full_name fullName, u.email from customers c
                join users u on u.id=c.user_id join accounts a on a.customer_id=c.id
                where ?='' or locate(?, c.full_name)>0 or locate(?, u.email)>0 or a.account_number=?
                order by c.id desc limit 20 offset ?""")
                .params(q, q, q, q, page * 20L).query().listOfRows();
    }
    public List<Map<String, Object>> customer(long id) {
        return db.sql("""
                select c.full_name fullName, u.email, c.mobile, c.address, c.version,
                  cast(c.date_of_birth as char) dateOfBirth, a.id accountId, a.account_number accountNumber,
                  a.type, a.status, cast(a.balance as char) balance
                from customers c join users u on u.id=c.user_id join accounts a on a.customer_id=c.id where c.id=?""")
                .param(id).query().listOfRows();
    }
    public int update(long id, CustomerUpdate u) {
        return db.sql("update customers set full_name=?, mobile=?, address=?, version=version+1 where id=? and version=?")
                .params(u.fullName().trim(), u.mobile(), u.address().trim(), id, u.version()).update();
    }
    public void setStatus(long accountId, String status) {
        db.sql("update accounts set status=?, version=version+1 where id=?").params(status, accountId).update();
    }
    public void audit(long actor, String action, String type, long target, String details) {
        db.sql("insert into audit_logs (actor_user_id, action, target_type, target_id, details) values (?,?,?,?,json_object('note', ?))")
                .params(actor, action, type, target, details).update();
    }
    public List<Map<String, Object>> auditLogs(int page) {
        return db.sql("""
                select id, actor_user_id actor, action, target_type targetType, target_id targetId,
                  details->>'$.note' note, date_format(created_at,'%Y-%m-%dT%H:%i:%sZ') createdAt
                from audit_logs order by id desc limit 20 offset ?""").param(page * 20L).query().listOfRows();
    }
    public List<Map<String, Object>> transactions(String q, String type, int page) {
        return db.sql("""
                select t.id, t.reference, a.account_number accountNumber, t.type, t.direction,
                  cast(t.amount as char) amount, cast(t.balance_after as char) balanceAfter, t.description,
                  date_format(t.created_at,'%Y-%m-%dT%H:%i:%sZ') createdAt
                from transaction_history t join accounts a on a.id=t.account_id
                where (?='' or locate(?,t.reference)>0 or a.account_number=?) and (? is null or t.type=?)
                order by t.id desc limit 20 offset ?""")
                .params(q, q, q, type, type, page * 20L).query().listOfRows();
    }
}
