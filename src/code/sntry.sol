function _update(address from, address to, uint256 value) internal virtual override {
    CurveStorage storage $ = _c();
    if (to != address(0) && from != address(0)) {
        _requireReceivePermitted($, from, to, value);
    }
    // …
}

function _requireReceivePermitted(CurveStorage storage $, address from, address to, uint256 value)
    internal
    view
{
    if (to == DEAD_ADDRESS || to == address(this) || to == $.graduatedPair) return;
    // …
    address badge = address($.verifiedBadge);

    (bool okTo, bytes memory dTo) = badge.staticcall(abi.encodeWithSelector(IVerifiedBadge.hasBadge.selector, to));
    if (okTo && dTo.length == 32 && abi.decode(dTo, (bool))) return;
    // … system addresses and badge-revoked exits are handled the same way
    revert TransferRecipientNotPermitted(to);
}
