import type { CodeLang } from '@/components/CodeBlock';
import type { ExperienceLevel, ModuleId } from '@/types/app';

export interface ModuleFieldGuide {
  moduleId: ModuleId;
  tagline: string;
  mentalModel: string;
  warStoryTitle: string;
  warStory: string;
  interviewTrap: string;
  diff: {
    title: string;
    lang: CodeLang;
    badLabel: string;
    badCode: string;
    goodLabel: string;
    goodCode: string;
    why: string;
  };
  roadmap: {
    starter: string;
    mid: string;
    senior: string;
  };
}

export const MODULE_FIELD_GUIDES: Record<ModuleId, ModuleFieldGuide> = {
  jcl: {
    moduleId: 'jcl',
    tagline: 'You are the air-traffic controller for z/OS batch.',
    mentalModel:
      'Think of a JCL job as a flight plan for the OS, not a programming language. JOB declares the mission and budget, EXEC picks the aircraft (PGM or PROC), and DD plugs in every runway, fuel line, and cargo bay before takeoff.',
    warStoryTitle: '2:14 AM · The Silent Overwrite on Restart',
    warStory:
      'A nightly extract created GDG.BILL(+1) in Step 1 and passed it via DISP=PASS into Step 3. Step 3 abended with SB37. Operations restarted at Step 3—and JCL failed immediately because temporary passed datasets vanish on restart. A 4-minute fix turned into a 90-minute full rerun.',
    interviewTrap:
      'Read COND=(4,LT) literally left to right: "If 4 < previous RC is TRUE, SKIP this step." RC=8 skips it; RC=4 runs it. Seniors almost always prefer IF/THEN/ELSE/ENDIF for clarity.',
    diff: {
      title: 'Step Skipping & Safe Dataset Cleanup',
      lang: 'jcl',
      badLabel: 'FRAGILE (FAILS IF MISSING)',
      badCode: `//DELSTEP  EXEC PGM=IEFBR14
//OLDFILE  DD DSN=PROD.WORK.TMP,DISP=(OLD,DELETE,DELETE)
//STEP02   EXEC PGM=PAYCALC,COND=(4,LT)
//* Ambiguous COND + fails JCL if OLDFILE missing`,
      goodLabel: 'PROD SAFE (IDEMPOTENT)',
      goodCode: `//DELSTEP  EXEC PGM=IEFBR14
//OLDFILE  DD DSN=PROD.WORK.TMP,DISP=(MOD,DELETE,DELETE),
//            SPACE=(TRK,(1,0)),UNIT=SYSDA
//RUNCHK   IF (DELSTEP.RC = 0 AND NOT ABEND) THEN
//STEP02   EXEC PGM=PAYCALC,PARMDD=PARMSIN
//         ENDIF`,
      why: 'DISP=(MOD,DELETE,DELETE) deletes the file whether or not it exists—making reruns completely idempotent. IF/THEN/ELSE reads clearly at 2 AM.',
    },
    roadmap: {
      starter: 'Master 80-col syntax, JOB/EXEC/DD, DISP, SPACE, DCB, IEFBR14, IEBGENER, and basic SDSF.',
      mid: 'Own GDGs, DFSORT/JOINKEYS, ICETOOL gates, PROCs/overrides, VSAM KSDS, and SB37/SD37/SE37.',
      senior: 'Design restartable idempotent jobs, SMS/PDSE/LARGE layouts, CA 11/Control-R safety, and S013/S913/S878 triage.',
    },
  },
  cobol: {
    moduleId: 'cobol',
    tagline: 'Fixed-width precision moving trillions without drift.',
    mentalModel:
      'Picture COBOL as a precision blueprint of physical mailboxes in RAM. Every byte is accounted for at compile time—PIC S9(5)V99 COMP-3 is literally 4 packed bytes with a sign nibble at the end. There is no garbage collector saving you from bad overlays.',
    warStoryTitle: '03:40 AM · The Record #4,812 S0C7 Bomb',
    warStory:
      'A file load ran cleanly for 2 years until an upstream vendor left spaces in an optional amount field. The COBOL program moved PIC X(9) straight into COMP-3 and added it—boom, S0C7 data exception killed the batch 40 minutes in. One IF NUMERIC guard would have routed it to the reject log.',
    interviewTrap:
      'Putting STOP RUN inside a called subprogram kills the ENTIRE run unit immediately—including the caller! Subprograms must use GOBACK (returns cleanly to caller or OS).',
    diff: {
      title: 'Preventing S0C7 & Subprogram Unit Crashes',
      lang: 'cobol',
      badLabel: 'CRASHES ON BAD INPUT',
      badCode: `MOVE IN-RAW-AMT TO WS-PACKED-AMT
ADD  WS-PACKED-AMT TO WS-TOTAL
IF WS-TOTAL < ZERO
   STOP RUN
END-IF.`,
      goodLabel: 'DEFENSIVE PROD COBOL',
      goodCode: `IF IN-RAW-NUM NUMERIC
   MOVE IN-RAW-NUM TO WS-PACKED-AMT
   ADD WS-PACKED-AMT TO WS-TOTAL
       ON SIZE ERROR PERFORM 9200-LOG-OVERFLOW
   END-ADD
ELSE
   PERFORM 9100-REJECT-BAD-REC
END-IF
GOBACK.`,
      why: 'Testing the redefined PIC S9 field with NUMERIC prevents S0C7 while still accepting valid signed EBCDIC overpunches; GOBACK returns safely to callers.',
    },
    roadmap: {
      starter: 'Four divisions, PIC/USAGE/COMP-3 byte math, MOVE/COMPUTE/EVALUATE, PERFORM, and sequential/VSAM I/O.',
      mid: 'OCCURS/SEARCH ALL, level-88, REDEFINES, STRING/UNSTRING, static vs dynamic CALL, File Status matrix.',
      senior: 'Match-merge checkpoints, CICS Channels/Containers + RESP, TRUNC/RENT/SSRANGE, CEEDUMP offset debugging & JSON GENERATE.',
    },
  },
  db2: {
    moduleId: 'db2',
    tagline: 'Set-based speed powered by access paths & clean commits.',
    mentalModel:
      'Think of DB2 like a locked warehouse with a smart GPS (Optimizer). The DBRM is your shipping list, BIND builds the GPS route (Package) using RUNSTATS traffic maps, and the consistency token is the barcode ensuring your COBOL program matches that exact route.',
    warStoryTitle: '01:12 AM · The Forgotten BIND (-818) & Lock Storm',
    warStory:
      'A hotfix recompiled a COBOL-DB2 batch module without rebinding its package—instant SQLCODE -818. Worse, a second batch job omitted commits inside a 2M-row cursor loop, escalating row locks into a full TABLESPACE lock and stalling CICS online users for 11 minutes.',
    interviewTrap:
      '-911 vs -913: both mean deadlock/timeout (00C90088 vs 00C9008E in SQLERRD(3)/DSNT501I), but -911 means Db2 ALREADY rolled back the UOW; -913 leaves rollback to the app (though a failing cursor FETCH closes the cursor).',
    diff: {
      title: 'Killing Tablespace Scans & -305 NULL Crashes',
      lang: 'sql',
      badLabel: 'TABLESPACE SCAN + NULL CRASH',
      badCode: `SELECT CUST_NAME
  INTO :WS-NAME
  FROM PROD.CUSTOMER
 WHERE YEAR(OPEN_DT) = 2026
   AND STATUS = 'A';`,
      goodLabel: 'INDEX RANGE SCAN + NULL SAFE',
      goodCode: `SELECT CUST_NAME
  INTO :WS-NAME :WS-NAME-IND
  FROM PROD.CUSTOMER
 WHERE OPEN_DT BETWEEN '2026-01-01' AND '2026-12-31'
   AND STATUS = 'A'
 FETCH FIRST 1 ROW ONLY
  WITH CS;`,
      why: 'YEAR(OPEN_DT) kills the index (Stage 2 scan). BETWEEN uses an index range scan, :WS-NAME-IND stops -305, and FETCH FIRST prevents -811.',
    },
    roadmap: {
      starter: 'STOGROUP→INDEX hierarchy, DCLGEN, CRUD/joins, NULL indicators, SQLCODE 0/+100/-811/-818, and 4-step cursors.',
      mid: 'Precompile/Compile/BIND, PKLIST & VERSION(AUTO), UR/CS/RS/RR isolation, -911 vs -913, basic utilities.',
      senior: 'PLAN_TABLE tuning (ACCESSTYPE/MATCHCOLS/INDEXONLY), SARGable Stage 1 SQL, window/MERGE/keyset paging, SYSPACKDEP & lock escalation.',
    },
  },
  mq: {
    moduleId: 'mq',
    tagline: 'Reliable asynchronous shock absorbers across systems.',
    mentalModel:
      'Think of IBM MQ as a bank pneumatic-tube network with receipts. Senders drop an envelope (MQMD + payload) into a tube and walk away; Queue Managers guarantee delivery even if the destination server is rebooting—and hold undeliverable mail on the DLQ with a sticky note (MQDLH).',
    warStoryTitle: '04:05 AM · The Poison Message Death Loop',
    warStory:
      'A malformed JSON message arrived on PAY.REQ.Q. The COBOL consumer failed parsing, called MQBACK, and immediately looped to MQGET—pulling the exact same message 12,000 times per minute and burning an entire CPU engine until MAXDEPTH filled downstream (MQRC 2053).',
    interviewTrap:
      'MQCMIT inside a CICS transaction throws MQRC 2012! Inside CICS, always use EXEC CICS SYNCPOINT so CICS coordinates both DB2 and MQ in one atomic Two-Phase Commit.',
    diff: {
      title: 'Handling Poison Messages Safely Under Syncpoint',
      lang: 'mq',
      badLabel: 'INFINITE ROLLBACK LOOP',
      badCode: `CALL 'MQGET' USING HCONN HOBJ MQMD MQGMO BUF
IF REASON = 0
   PERFORM 3000-PARSE-AND-UPDATE
   IF WS-ERR-FLAG = 'Y'
      CALL 'MQBACK' USING HCONN COMPCODE REASON
   END-IF
END-IF`,
      goodLabel: 'BACKOUT THRESHOLD + BOQ',
      goodCode: `CALL 'MQGET' USING HCONN HOBJ MQMD MQGMO BUF
IF MQMD-BACKOUTCOUNT >= WS-BOTHRESH
   PERFORM 7000-MOVE-TO-BOQ
   CALL 'MQCMIT' USING HCONN COMPCODE REASON
   EXIT PARAGRAPH
END-IF
PERFORM 3000-PARSE-AND-UPDATE`,
      why: 'Checking MQMD.BackoutCount against BOTHRESH diverts toxic messages onto the backout queue instead of blocking valid orders forever.',
    },
    roadmap: {
      starter: '5 queue types, Sender/Receiver/SVRCONN, MQMD MsgId/CorrelId, persistence, MQCONN→MQDISC, MQRC 2033/2085.',
      mid: 'MQPUT1 vs loop MQOPEN, DLQ/MQDLH, triggering/INITQ, request-reply correlation, basic MQSC.',
      senior: 'Pub/Sub topics, clusters (DEFBIND), BackoutCount/idempotency, CHLAUTH/TLS mTLS, RRS/XA 2PC & MQRC 2012/2035/2053/2080.',
    },
  },
  apis: {
    moduleId: 'apis',
    tagline: 'Bridge rock-solid core ledgers to modern cloud & mobile.',
    mentalModel:
      'Think of z/OS Connect as a high-speed bilingual diplomat sitting inside WebSphere Liberty (zIIP-eligible). It translates modern UTF-8 JSON/OpenAPI at the embassy door into fixed-width EBCDIC copybooks for CICS/IMS/DB2—while enforcing RACF passports on every request.',
    warStoryTitle: '11:30 AM · Peak-Hour Cloud Timeout Outage',
    warStory:
      'A COBOL CICS transaction called an external fraud REST API with no read timeout. When the cloud vendor slowed to 9 seconds, 250 CICS tasks hung waiting—hitting MAXTASK and taking down unrelated balance lookups across the bank for 22 minutes.',
    interviewTrap:
      'Never map PIC S9(13)V99 COMP-3 currency blindly to JSON float numbers—JavaScript IEEE-754 floats lose pennies! Serialize high-precision money as JSON decimal strings.',
    diff: {
      title: 'Copybook Money & Nullable Arrays in JSON',
      lang: 'json',
      badLabel: 'DRIFT + GARBAGE ARRAYS',
      badCode: `{
  "acctId": "0012345   ",
  "balance": 1000000.1000000001,
  "openDate": "00000000",
  "items": [{ "code": "A1" }, { "code": "" }, { "code": "" }]
}`,
      goodLabel: 'CLEAN CONTRACT JSON',
      goodCode: `{
  "acctId": "0012345",
  "balance": "1000000.10",
  "openDate": null,
  "items": [{ "code": "A1" }]
}`,
      why: 'Trim PIC X spaces, pass money as exact decimal strings, convert zero-dates to null, and honor OCCURS DEPENDING ON counts.',
    },
    roadmap: {
      starter: 'API Provider vs Requester, OpenAPI/Swagger, PIC X trimming, OCCURS DEPENDING ON, REST vs async MQ/Kafka.',
      mid: 'z/OS Connect Liberty/IPIC/.sar/.ara/BAQEXEC, CCSID 037↔1208, COMMAREA 32KB vs Containers, HTTP status mapping.',
      senior: 'DB2 Native REST, timeouts/circuit breakers, Idempotency-Key, SMF 123 tracing, Strangler Fig, CDC & Outbox pattern.',
    },
  },
  schedulers: {
    moduleId: 'schedulers',
    tagline: 'Choreograph thousands of nightly jobs with zero missed SLAs.',
    mentalModel:
      'CA 7 and Control-M are the orchestra conductors of batch processing. CA 7 moves jobs through Request → Ready → Active queues using triggers & VRM locks; Control-M uses SMART Folders, IN/OUT conditions, and ON/DO rules across both z/OS and cloud agents.',
    warStoryTitle: '06:00 AM · The Phantom Month-End Early Fire',
    warStory:
      'An operator manually posted a Control-M STAT condition during a Tuesday recovery and forgot to delete it. On Wednesday morning, the payroll posting job fired immediately—2 hours before the input extract finished—processing an empty GDG and waking up VPs.',
    interviewTrap:
      'Control-M %%ODATE is the logical business Order Date, NOT physical run date (%%RDATE). A job running at 00:45 AM still carries yesterday’s ODATE—mixing them causes off-by-one billing bugs!',
    diff: {
      title: 'Safe Condition Cleanup vs Stale STAT Risk',
      lang: 'cmd',
      badLabel: 'PERSISTS ACROSS DAYS',
      badCode: `ON OSCOMPSTAT EQ 0
  DO COND ADD PAYROLL_DONE STAT
  DO OK`,
      goodLabel: 'ODATE-SCOPED + STEP CHECK',
      goodCode: `ON PGMST STEP02 PROCST * CODES C0000
  DO COND ADD PAYROLL_DONE ODAT
  DO COND DEL PAYROLL_PREV ODAT
ON PGMST * CODES >C0004
  DO SHOUT URGENT 'PAYROLL RC>4 CHECK SYSOUT'`,
      why: 'Scoping conditions to ODAT (Order Date) ensures each business day isolates cleanly without phantom next-day triggers.',
    },
    roadmap: {
      starter: 'CA 7 Request/Ready/Active queues, SCAL, DEMAND/HOLD; Control-M SMART Folders, IN/OUT conditions, NOTOK & RERUN.',
      mid: 'CA 7 DB.1–DB.10, LQ/LRLOG/FSTRUC, SCHID & RESOLV; Control-M %%ODATE vs %%RDATE, Quantitative/Control resources, cyclic jobs.',
      senior: 'CA 11 RMS & VRM, ARF auto-recovery, Control-R, MFT, BIM SLA forecasting, ON PGMST, and CA 7 ↔ Control-M migrations.',
    },
  },
  scm: {
    moduleId: 'scm',
    tagline: 'Ship change safely with airtight audits, footprints & rollback.',
    mentalModel:
      'Think of Endevor and ChangeMan ZMF as nuclear-grade vault airlocks for production code. Nothing gets compiled or promoted blindly: dependencies are tracked (ACM / Impact Analysis), packages are validated & locked (CAST / Audit+Freeze), and every load module carries a tamper-proof birth certificate (Footprint / Baseline).',
    warStoryTitle: '02:30 AM · The Unrecompiled Copybook Domino',
    warStory:
      'A developer lengthened a field inside a shared customer copybook and promoted only 1 of 4 programs using it. The other 3 untouched COBOL programs immediately abended with S0C4/S0C7 in production. Running ACMQ (Endevor) or Impact Analysis + Audit (ChangeMan) would have caught all 3 before Freeze.',
    interviewTrap:
      'Never bypass an Endevor C1G0265W sync warning or a ChangeMan SYNCH audit error with a force flag—merge the latest upstream source first or you will silently wipe out a teammate’s production fix.',
    diff: {
      title: 'Safe Package Release Governance',
      lang: 'cmd',
      badLabel: 'BYPASSES SYNC & AUDIT',
      badCode: `* Copybook modified alone, force-installed!
UPDATE ELEMENT 'CUSTCPY' OPTIONS OVERRIDE SIGNOUT
INSTALL PACKAGE CHG00421 * skipped AUDIT + recompiles`,
      goodLabel: 'FULL DEPENDENCY PACKAGE',
      goodCode: `MOVE ELEMENT 'CUSTCPY'   FROM ENV 'DEV' TO ENV 'TEST'
MOVE ELEMENT 'CUSTPGM1'  FROM ENV 'DEV' TO ENV 'TEST'
MOVE ELEMENT 'CUSTPGM2'  FROM ENV 'DEV' TO ENV 'TEST'
  OPTIONS CCID 'CHG00421' COMMENT 'Include copybook impacts'
* Run AUDIT -> FREEZE/CAST -> APPROVE -> EXECUTE/INSTALL`,
      why: 'Bundling every impacted program with the changed copybook guarantees aligned layouts and passing DB2 consistency tokens.',
    },
    roadmap: {
      starter: 'Endevor Env→Sys→Sub→Type→Stage & actions; ChangeMan Staging vs Baseline, Create→Audit→Freeze→Install.',
      mid: 'Endevor Packages/CAST/Footprinting & SIGNOUT; ChangeMan component codes, DB2 Option, REVERT vs BACKOUT.',
      senior: 'ACM/ACMQ, processor symbolics & C1G0265W, SHIP/BACKIN, Git Bridge/Zowe CLI, CMN* skeletons, XML/REST & Endevor ↔ ZMF mapping.',
    },
  },
};

export function inferNoteLevel(noteId: string, subtopic: string): ExperienceLevel {
  const s = subtopic.toLowerCase();
  const numMatch = noteId.match(/-n(\d+)$/);
  const n = numMatch ? Number(numMatch[1]) : 1;
  if (n <= 2) return 'starter';
  if (
    n >= 8 ||
    s.includes('vsam') ||
    noteId === 'jcl-n12' ||
    noteId === 'cobol-n9' ||
    noteId === 'cobol-n11' ||
    noteId === 'db2-n6' ||
    noteId === 'db2-n10' ||
    noteId === 'db2-n11' ||
    noteId === 'mq-n7' ||
    noteId === 'mq-n8' ||
    noteId === 'mq-n9' ||
    noteId === 'apis-n8' ||
    noteId === 'apis-n9' ||
    noteId === 'sched-n7' ||
    noteId === 'sched-n10' ||
    noteId === 'scm-n6' ||
    noteId === 'scm-n7' ||
    noteId === 'scm-n9' ||
    noteId === 'scm-n10'
  ) {
    return 'senior';
  }
  return 'mid';
}
