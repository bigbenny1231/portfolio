pub(crate) fn policy_check(
    v: &Vault,
    now: u64,
    receiver: &AccountId,
    amount: u128,
) -> Option<&'static str> {
    if v.state_at(now) != VaultState::Alive {
        return Some("vault_not_alive");
    }
    if !v.policy.allowlist.is_empty() && !v.policy.allowlist.contains(receiver) {
        return Some("receiver_not_allowlisted");
    }
    if amount > v.policy.per_tx_max.0 {
        return Some("over_per_tx_max");
    }
    if v.spent_in_window(now).saturating_add(amount) > v.policy.daily_max.0 {
        return Some("over_daily_max");
    }
    if amount > v.balance {
        return Some("insufficient_balance");
    }
    None
}
