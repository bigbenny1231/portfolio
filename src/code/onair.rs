pub fn commit_frames(
    ctx: Context<CommitFrames>,
    subject: Pubkey,
    root: [u8; 32],
    frame_count: u32,
    first_ts: i64,
    last_ts: i64,
) -> Result<()> {
    require!(frame_count > 0 && last_ts >= first_ts, ProofError::BadParams);
    let t = now()?;
    let f = &mut ctx.accounts.frames;
    if f.committed_at != 0 {
        let verdict = &ctx.accounts.verdict;
        require!(verdict.data_is_empty() && *verdict.owner != crate::ID, ProofError::FramesFrozen);
        let info = subject_info(&subject, ctx.remaining_accounts)?.ok_or(ProofError::FramesFrozen)?;
        require!(t <= info.window_end.saturating_add(params::FRAME_REPLACE_GRACE_SECS), ProofError::FramesFrozen);
        f.revision = f.revision.checked_add(1).ok_or(ProofError::MathOverflow)?;
    } else {
        f.revision = 1;
    }
    // … store root, frame_count, first_ts, last_ts; emit FramesCommitted
}
