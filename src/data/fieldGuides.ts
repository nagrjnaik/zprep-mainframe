import type { CodeLang } from '@/components/CodeBlock';
import type { ModuleId } from '@/types/app';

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
}

export const MODULE_FIELD_GUIDES: Record<ModuleId, ModuleFieldGuide> = {
  jcl: {
    moduleId: 'jcl',
    tagline: 'You are the air-traffic controller for z/OS batch.',
    mentalModel:
      'Think of a JCL job as a flight plan for the OS, not a programming language. JOB declares the mission and budget, EXEC picks the aircraft (PGM or PROC), and DD plugs in every runway, fuel line, and cargo bay before takeoff.',
    warStoryTitle: '2:14 AM · The Silent Overwrite on Restart',
    warStory:
      'A nightly extract created GDG.BILL(+1) in Step 1 and passed it via DISP=PASS into Step 3. Step 3 abended with SB37. Operations restarted at Step 3—and JCL failed immediately because passed/uncataloged handoffs (and &&TEMP files) do not survive step restarts. A 4-minute fix turned into a 90-minute full rerun.',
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
  },
  cics: {
    moduleId: 'cics',
    tagline: 'Sub-second online tasks serving thousands on one z/OS region.',
    mentalModel:
      'Picture CICS like a high-speed bank teller counter. Never let a teller sit waiting while a customer reads a brochure (conversational)! Hand them the screen, close the ticket (RETURN TRANSID), and grab the next customer—resuming from COMMAREA or a Channel/Container when they hit Enter.',
    warStoryTitle: '10:42 AM · Unhandled MAPFAIL & ASRA Storm',
    warStory:
      'A newly deployed 3270 inquiry screen omitted RESP() on RECEIVE MAP. Whenever tellers hit Enter without typing a filter, the terminal blew up with AEI9—flooding the helpdesk! Adding RESP() plus a clean Xpediter/CICS (XPED) QA trace eliminated both AEI9 and a lurking S0C7 (ASRA) before month-end.',
    interviewTrap:
      'Inside CICS-Db2, NEVER code EXEC SQL COMMIT or STOP RUN! CICS owns Two-Phase Commit across Db2, recoverable VSAM, and TSQ/TDQ—always call EXEC CICS SYNCPOINT (and end top-level tasks with EXEC CICS RETURN).',
    diff: {
      title: 'Safe RECEIVE MAP & Atomic CICS-Db2 Commit',
      lang: 'cobol',
      badLabel: 'ABENDS AEI9 + BREAKS 2PC',
      badCode: `EXEC CICS RECEIVE MAP('CUSTM1') MAPSET('CUSTMS')
     INTO(CUSTM1I) END-EXEC.
EXEC SQL UPDATE ACCT SET BAL = :WS-BAL END-EXEC.
EXEC SQL COMMIT END-EXEC.`,
      goodLabel: 'PROD SAFE (RESP + SYNCPOINT)',
      goodCode: `EXEC CICS RECEIVE MAP('CUSTM1') MAPSET('CUSTMS')
     INTO(CUSTM1I) RESP(WS-RESP) END-EXEC.
IF WS-RESP = DFHRESP(MAPFAIL)
   MOVE 'NO CHANGES ENTERED' TO MSGO
ELSE
   EXEC SQL UPDATE ACCT SET BAL = :WS-BAL END-EXEC
   EXEC CICS SYNCPOINT RESP(WS-RESP) END-EXEC
END-IF.`,
      why: 'RESP() handles empty Enter / Clear cleanly instead of AEI9, and EXEC CICS SYNCPOINT coordinates Db2 + recoverable VSAM atomically.',
    },
  },
  sql: {
    moduleId: 'sql',
    tagline: '6 steps from tables & SELECT up to joins, CTEs, and window functions.',
    mentalModel:
      'Start with the table shape (PK/FK) → read rows (SELECT/WHERE) → change safely (CRUD + COMMIT) → join tables → summarize (GROUP BY) → level up (CTEs & windows).',
    warStoryTitle: '09:15 AM · The Silent Zero-Row Audit Report',
    warStory:
      'A compliance query ran clean with SQLCODE 0 and emailed zero exceptions to regulators for three straight mornings. One nullable row had entered the blacklist table, turning WHERE CUST_ID NOT IN (SELECT ...) into UNKNOWN for every single customer. Switching to NOT EXISTS restored 142 flagged alerts instantly.',
    interviewTrap:
      'Filtering a right-table column in WHERE after a LEFT JOIN drops all NULL-padded unmatched rows—silently converting it into an INNER JOIN. Keep right-table filters inside the ON clause.',
    diff: {
      title: 'Eliminating the NOT IN NULL Trap & Broken LEFT JOIN',
      lang: 'sql',
      badLabel: '0 ROWS + INNER JOIN BUG',
      badCode: `SELECT c.CUST_ID, p.AMT
  FROM PROD.CUSTOMER c
  LEFT JOIN PROD.PAYMENT p ON p.CUST_ID = c.CUST_ID
 WHERE p.STATUS = 'PAID'
   AND c.CUST_ID NOT IN (SELECT CUST_ID FROM PROD.BLOCKED);`,
      goodLabel: 'NULL-SAFE + TRUE LEFT JOIN',
      goodCode: `SELECT c.CUST_ID, p.AMT
  FROM PROD.CUSTOMER c
  LEFT JOIN PROD.PAYMENT p
    ON p.CUST_ID = c.CUST_ID AND p.STATUS = 'PAID'
 WHERE NOT EXISTS (
   SELECT 1 FROM PROD.BLOCKED b WHERE b.CUST_ID = c.CUST_ID
 );`,
      why: 'Moving p.STATUS into ON keeps unmatched customers, and NOT EXISTS stays immune to NULL values inside PROD.BLOCKED.',
    },
  },
  schedulers: {
    moduleId: 'schedulers',
    tagline: 'Choreograph thousands of nightly jobs with zero missed SLAs.',
    mentalModel:
      'CA 7 and the BMC Control-M GUI are the orchestra conductors of batch processing. CA 7 moves jobs through Request → Ready → Active queues using triggers & VRM locks; Control-M uses Planning Workspaces (Folders, Prerequisites/Events, Actions/If-Actions, Site Standards), Monitoring Viewpoints (Why, Waiting Info, Neighborhood, Output), Forecast simulations, and SLA Services.',
    warStoryTitle: '06:00 AM · The Phantom Month-End Early Fire',
    warStory:
      'An operator manually posted a Control-M STAT event (condition) during a Tuesday recovery and forgot to delete it. On Wednesday morning, the payroll posting job fired immediately—2 hours before the input extract finished—processing an empty GDG and waking up VPs.',
    interviewTrap:
      'Control-M %%ODATE is the logical business Order Date, NOT physical run date (%%RDATE). And never click Set to OK blindly in Monitoring—it marks the failed job green and fires downstream Events to Add immediately!',
    diff: {
      title: 'Safe Event (Condition) Cleanup vs Stale STAT Risk',
      lang: 'cmd',
      badLabel: 'PERSISTS ACROSS DAYS',
      badCode: `Actions -> If-Action: OSCOMPSTAT EQ 0
  Add Event: PAYROLL_DONE (STAT)  * leaks into tomorrow!
* Blind Monitoring click: "Set to OK" without fixing output`,
      goodLabel: 'ODAT-SCOPED + STEP CHECK',
      goodCode: `Actions -> If-Action: PGMST STEP02 PROCST * CODES C0000
  Add Event: PAYROLL_DONE (ODAT)
  Delete Event: PAYROLL_PREV (ODAT)
If-Action: PGMST * CODES >C0004
  Notify: URGENT 'PAYROLL RC>4 CHECK OUTPUT'`,
      why: 'Scoping Events to ODAT (Order Date) isolates each business day cleanly in Planning & Monitoring with zero phantom next-day triggers.',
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
      'Never bypass an Endevor SMGR116E/C sync error or a ChangeMan SYNCH audit error with a force flag—merge the latest upstream source first or you will silently wipe out a teammate’s production fix.',
    diff: {
      title: 'Safe Package Release Governance',
      lang: 'cmd',
      badLabel: 'BYPASSES SYNC & AUDIT',
      badCode: `* Copybook modified alone, force-installed!
UPDATE ELEMENT 'CUSTCPY' OPTIONS OVERRIDE SIGNOUT
INSTALL PACKAGE CHG00421 * skipped AUDIT + recompiles`,
      goodLabel: 'FULL DEPENDENCY PACKAGE',
      goodCode: `MOVE ELEMENT 'CUSTCPY'  FROM ENV 'DEV' SYS 'CUST' SUB 'APP' TYPE 'COPY' STAGE 2
MOVE ELEMENT 'CUSTPGM1' FROM ENV 'DEV' SYS 'CUST' SUB 'APP' TYPE 'COBOL' STAGE 2
MOVE ELEMENT 'CUSTPGM2' FROM ENV 'DEV' SYS 'CUST' SUB 'APP' TYPE 'COBOL' STAGE 2
  OPTIONS CCID 'CHG00421' COMMENT 'Include copybook impacts'
* MOVE follows the map; run AUDIT -> CAST/FREEZE -> APPROVE -> EXECUTE`,
      why: 'Bundling every impacted program with the changed copybook guarantees aligned layouts and passing DB2 consistency tokens.',
    },
  },
  rexx: {
    moduleId: 'rexx',
    tagline: 'Automate z/OS reports, ISPF edits, Db2 checks & SDSF in minutes.',
    mentalModel:
      'Think of REXX as the duct tape and Swiss Army knife of z/OS. Put /* REXX */ on line 1, parse any messy output cleanly with PARSE, hold tables effortlessly in compound stems (totals. = 0), read whole files via EXECIO * DISKR (STEM rec. FINIS, and talk straight to TSO, ISPF, SDSF, or Db2 (DSNREXX).',
    warStoryTitle: '08:10 AM · The Uninitialized Typo & Locked DD',
    warStory:
      'A quick audit EXEC misspelled "errCount" as "errCnt" without SIGNAL ON NOVALUE—so it printed "ERRCNT" and exited RC=0 while leaving INDD allocated in the TSO session (failing the next run with IKJ56246I; cross-job ENQ contention is IKJ56225I). Two guard lines make every ops tool rock solid.',
    interviewTrap:
      'PARSE ARG a, b (comma!) separates distinct CALL arguments; PARSE ARG a b (space!) splits words inside argument 1 only. And always write PROCEDURE EXPOSE stem. with the trailing dot!',
    diff: {
      title: 'Safe Dataset I/O & NOVALUE Guard',
      lang: 'rexx',
      badLabel: 'TYPO + LEAKED DD',
      badCode: `/* Missing SIGNAL ON NOVALUE & FINIS/FREE */
ADDRESS TSO "ALLOC FI(INDD) DA('PROD.LOG') SHR"
ADDRESS MVS "EXECIO * DISKR INDD (STEM rec."
SAY 'Errors:' errCnt`,
      goodLabel: 'PROD-GRADE REXX',
      goodCode: `/* REXX */
NUMERIC DIGITS 18
SIGNAL ON NOVALUE
ADDRESS TSO "ALLOC FI(INDD) DA('PROD.LOG') SHR REUSE"
ADDRESS MVS "EXECIO * DISKR INDD (STEM rec. FINIS"
ADDRESS TSO "FREE FI(INDD)"
SAY 'Records read:' rec.0`,
      why: 'SIGNAL ON NOVALUE catches typos immediately, (FINIS flushes and closes the dataset, and FREE FI releases the ENQ cleanly.',
    },
  },
};
