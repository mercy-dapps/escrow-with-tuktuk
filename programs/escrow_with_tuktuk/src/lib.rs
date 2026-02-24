use anchor_lang::prelude::*;

mod instructions;
mod state;
mod error;

use instructions::*;

declare_id!("oan6JAagDiinsexGWUGzqdddXRYaP4BJnyyitERWJrB");

#[program]
pub mod escrow_with_tuktuk {
    use super::*;

    pub fn make(ctx: Context<Make>, seed: u64, deposit: u64, receive: u64) -> Result<()> {
        ctx.accounts.init_escrow(seed, receive, &ctx.bumps)?;
        ctx.accounts.deposit(deposit)
    }

    pub fn refund(ctx: Context<Refund>) -> Result<()> {
        ctx.accounts.refund_and_close_vault()
    }

    pub fn take(ctx: Context<Take>) -> Result<()> {
        ctx.accounts.deposit()?;
        ctx.accounts.withdraw_and_close_vault()
    }

    pub fn refund_after_2_days(ctx: Context<RefundAfter2Days>) -> Result<()> {
        ctx.accounts.refund_and_close_vault_after_2_days_of_no_taker()
    }

    // pub fn schedule(ctx: Context<Schedule>, task_id: u16) -> Result<()> {
    //     ctx.accounts.schedule(task_id, &ctx.bumps)
    // }
}
