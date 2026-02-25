import * as anchor from "@coral-xyz/anchor";
import { Program, BN } from "@coral-xyz/anchor";
import { EscrowWithTuktuk } from "../target/types/escrow_with_tuktuk";
import { Keypair, SystemProgram, Transaction, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";

import { taskKey, taskQueueAuthorityKey, PROGRAM_ID as TUKTUK_PROGRAM_ID } from "@helium/tuktuk-sdk";

import {
  getAssociatedTokenAddressSync, TOKEN_2022_PROGRAM_ID, getMinimumBalanceForRentExemptMint,
  createInitializeMint2Instruction,
  createAssociatedTokenAccountIdempotentInstruction,
  createMintToInstruction,
  MINT_SIZE,
} from "@solana/spl-token";
import { randomBytes } from "crypto";

describe("escrow_with_tuktuk", () => {
  // Configure the client to use the local cluster.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const connection = provider.connection;

    const wallet=provider.wallet as anchor.Wallet;


  const program = anchor.workspace.escrowWithTuktuk as Program<EscrowWithTuktuk>;

   const taskQueue = new anchor.web3.PublicKey("EkVMyzpSXyL6re4B1H7w3Gfp9ALgb6FLFaaDQdPmU5nS");  
  const queueAuthority = anchor.web3.PublicKey.findProgramAddressSync([Buffer.from("queue_authority")], program.programId)[0];
  const taskQueueAuthority = taskQueueAuthorityKey(taskQueue, queueAuthority)[0];


 const tokenProgram = TOKEN_2022_PROGRAM_ID;

  const confirm = async (signature: string): Promise<string> => {
    const block = await connection.getLatestBlockhash();

    await connection.confirmTransaction({
      signature,
      ...block,
    });

    return signature;
  };

  const log = async (signature: string): Promise<string> => {
    console.log(
      `Your transaction signature: https://explorer.solana.com/transaction/${signature}?cluster=custom&customUrl=${connection.rpcEndpoint}`
    );

    return signature;
  };

  const [maker, taker, mintA, mintB] = Array.from({ length: 4 }, () =>
    Keypair.generate()
  );

  const [makerAtaA, makerAtaB, takerAtaA, takerAtaB] = [maker, taker]
    .map((a) =>
      [mintA, mintB].map((m) =>
        getAssociatedTokenAddressSync(
          m.publicKey,
          a.publicKey,
          false,
          tokenProgram
        )
      )
    )
    .flat();

  const seed = new BN(randomBytes(8));

  const escrow = PublicKey.findProgramAddressSync(
    [
      Buffer.from("escrow"),
      maker.publicKey.toBuffer(),
      seed.toArrayLike(Buffer, "le", 8),
    ],
    program.programId
  )[0];

  const vault = getAssociatedTokenAddressSync(
    mintA.publicKey,
    escrow,
    true,
    tokenProgram
  );

  const accounts = {
    maker: maker.publicKey,
    taker: taker.publicKey,
    mintA: mintA.publicKey,
    mintB: mintB.publicKey,
    makerAtaA,
    makerAtaB,
    takerAtaA,
    takerAtaB,
    escrow,
    vault,
    tokenProgram,
  };

  it("Airdrop and create mint", async () => {
    let lamports = await getMinimumBalanceForRentExemptMint(connection);

    let tx = new Transaction();

    tx.instructions = [
      ...[maker, taker].map((a) =>
        SystemProgram.transfer({
          fromPubkey: provider.publicKey,
          toPubkey: a.publicKey,
          lamports: 10 * LAMPORTS_PER_SOL,
        })
      ),
      ...[mintA, mintB].map((m) =>
        SystemProgram.createAccount({
          fromPubkey: provider.publicKey,
          newAccountPubkey: m.publicKey,
          lamports,
          space: MINT_SIZE,
          programId: tokenProgram,
        })
      ),
      ...[
        { mint: mintA.publicKey, authority: maker.publicKey, ata: makerAtaA },
        { mint: mintB.publicKey, authority: taker.publicKey, ata: takerAtaB },
      ].flatMap((x) => [
        createInitializeMint2Instruction(
          x.mint,
          6,
          x.authority,
          null,
          tokenProgram
        ),
        createAssociatedTokenAccountIdempotentInstruction(
          provider.publicKey,
          x.ata,
          x.authority,
          x.mint,
          tokenProgram
        ),
        createMintToInstruction(
          x.mint,
          x.ata,
          x.authority,
          1e9,
          undefined,
          tokenProgram
        ),
      ]),
    ];

    await provider.sendAndConfirm(tx, [maker, taker, mintA, mintB]).then(log);
  });

  it("Make", async () => {
    await program.methods
      .make(seed, new BN(1e6), new BN(1e6))
      .accounts({ ...accounts })
      .signers([maker])
      .rpc()
      .then(confirm)
      .then(log);
  });

   it("Schedule", async () => {
  const taskId = 0;
  const [taskPda] = taskKey(taskQueue, taskId);
  
  try {
    const tx = await program.methods.schedule(taskId).accountsPartial({
      maker: wallet.publicKey,
      mintA: mintA.publicKey,
      makerAtaA,
      escrow,
      vault,
      task: taskPda,
      taskQueue,
      queueAuthority,
      systemProgram: anchor.web3.SystemProgram.programId,
      taskQueueAuthority: taskQueueAuthority,
      tuktukProgram: TUKTUK_PROGRAM_ID,
      tokenProgram: TOKEN_2022_PROGRAM_ID,
    }).rpc();
    
    console.log("Schedule completed", tx);
  } catch (error) {
    console.error("Error scheduling task:", error);
  }
});

  it.skip("Refund", async () => {
    await program.methods
      .refund()
      .accounts({ ...accounts })
      .signers([maker])
      .rpc()
      .then(confirm)
      .then(log);
  });

  it.skip("Take", async () => {
    await program.methods
      .take()
      .accounts({ ...accounts })
      .signers([taker])
      .rpc()
      .then(confirm)
      .then(log);
  });

});
