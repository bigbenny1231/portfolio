    function verify(bytes memory pubkey, bytes calldata sig, bytes32 digest) internal view {
        if (pubkey.length != QorePQCConstants.PUBKEY_LENGTH) revert BadPubkeyLength(pubkey.length);
        if (sig.length != QorePQCConstants.SIGNATURE_LENGTH) revert BadSignatureLength(sig.length);
        _verify(pubkey, sig, digest);
    }

    /// @dev Same as verify but for a signature held in memory (rotation proof is calldata too, kept for symmetry).
    function _verify(bytes memory pubkey, bytes memory sig, bytes32 digest) private view {
        (bool ok, bytes memory ret) = QorePQCConstants.PQC_VERIFY
            .staticcall(abi.encodeCall(IQorePQCVerify.pqcVerify, (pubkey, sig, abi.encodePacked(digest))));
        if (!ok || ret.length != 32) revert PrecompileUnavailable(QorePQCConstants.PQC_VERIFY);
        if (abi.decode(ret, (uint256)) != 1) revert PQSignatureInvalid();
    }
