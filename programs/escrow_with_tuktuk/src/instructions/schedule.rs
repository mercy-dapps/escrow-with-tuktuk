// use anchor_lang::solana_program::instruction::Instruction;
// use anchor_lang::{prelude::*, InstructionData as _};
// use anchor_spl::token_interface::TokenInterface;
// use anchor_spl::{
//     associated_token::AssociatedToken,
//     token_interface::{Mint, TokenAccount}
// };
// use tuktuk_program::{
//     compile_transaction,
//     tuktuk::{
//         cpi::{accounts::QueueTaskV0, queue_task_v0},
//         program::Tuktuk,
//         types::TriggerV0,
//     },
//     types::QueueTaskArgsV0,
//     TransactionSourceV0,
// };

// use crate::state::Escrow;

// #[derive(Accounts)]
// pub struct Schedule<'info> {
//     #[account(mut)]
//     pub maker: Signer<'info>,
//     #[account()]
//     mint_a: InterfaceAccount<'info, Mint>,
//     #[account(
//         mut,
//         associated_token::mint = mint_a,
//         associated_token::authority = maker,
//     )]
//     maker_ata_a: InterfaceAccount<'info, TokenAccount>,
//     #[account(
//         mut,
//         close = maker,
//         has_one = mint_a,
//         has_one = maker,
//         seeds = [b"escrow", maker.key().as_ref(), escrow.seed.to_le_bytes().as_ref()],
//         bump = escrow.bump,
//     )]
//     pub escrow: Account<'info, Escrow>,
//     #[account(
//         mut,
//         associated_token::mint = mint_a,
//         associated_token::authority = escrow,
//     )]
//     vault: InterfaceAccount<'info, TokenAccount>,
//     /// CHECK: Don't need to parse this account, just using it in CPI
//     #[account(mut)]
//     pub task_queue: UncheckedAccount<'info>,
//     /// CHECK: Don't need to parse this account, just using it in CPI
//     #[account(mut)]
//     pub task_queue_authority: UncheckedAccount<'info>,
//     /// CHECK: Initialized in CPI
//     #[account(mut)]
//     pub task: UncheckedAccount<'info>,
//     /// CHECK: Via seeds
//     #[account(
//         mut,
//         seeds = [b"queue_authority"],
//         bump
//     )]
//     pub queue_authority: AccountInfo<'info>,

//     pub associated_token_program: Program<'info, AssociatedToken>,
//     pub token_program: Interface<'info, TokenInterface>,
    
//     pub system_program: Program<'info, System>,
//     pub tuktuk_program: Program<'info, Tuktuk>,
// }

// impl<'info> Schedule<'info> {
//     pub fn schedule(&mut self, task_id: u16, bumps: &ScheduleBumps) -> Result<()> {
//         let escrow = &self.escrow;
//         let time = escrow.created_at + 2 * 24 * 60 * 60;

//         let accounts = vec![
//             AccountMeta::new(self.maker.key(), true),
//             AccountMeta::new_readonly(self.mint_a.key(), false),
//             AccountMeta::new(self.maker_ata_a.key(), true),
//             AccountMeta::new(self.escrow.key(), true),
//             AccountMeta::new(self.vault.key(), true),
//             AccountMeta::new_readonly(self.token_program.key(), false),
//             AccountMeta::new_readonly(self.system_program.key(), false),
//         ];

//         let (compiled_tx, _) = compile_transaction(
//             vec![Instruction {
//                 program_id: crate::ID,
//                 accounts,
//                 data: crate::instruction::RefundAfter2Days {}.data(),
//             }],
//             vec![],
//         )
//         .unwrap();

//         queue_task_v0(
//             CpiContext::new_with_signer(
//                 self.tuktuk_program.to_account_info(),
//                 QueueTaskV0 {
//                     payer: self.maker.to_account_info(),
//                     queue_authority: self.queue_authority.to_account_info(),
//                     task_queue: self.task_queue.to_account_info(),
//                     task_queue_authority: self.task_queue_authority.to_account_info(),
//                     task: self.task.to_account_info(),
//                     system_program: self.system_program.to_account_info(),
//                 },
//                 &[&["queue_authority".as_bytes(), &[bumps.queue_authority]]],
//             ),
//             QueueTaskArgsV0 {
//                 trigger: TriggerV0::Timestamp(time),
//                 transaction: TransactionSourceV0::CompiledV0(compiled_tx),
//                 crank_reward: Some(1_500_000),
//                 free_tasks: 1,
//                 id: task_id,
//                 description: "escrow refund after 2 days".to_string(),
//             },
//         )?;

//         Ok(())
//     }
// }
