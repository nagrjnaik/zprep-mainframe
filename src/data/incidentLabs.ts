import type { CodeLang } from '@/components/CodeBlock';
import type { ExperienceLevel, ModuleId } from '@/types/app';

export interface IncidentOption {
  label: string;
  detail: string;
  isCorrect: boolean;
  feedback: string;
}

export interface IncidentLab {
  id: string;
  moduleId: ModuleId;
  level: ExperienceLevel;
  timeStamp: string;
  title: string;
  severity: 'SEV-1' | 'SEV-2';
  brief: string;
  artifactLabel: string;
  lang: CodeLang;
  code: string;
  suspectLine: number; // 1-indexed line user taps
  suspectPrompt: string;
  suspectHint: string;
  suspectExplain: string;
  fixPrompt: string;
  options: [IncidentOption, IncidentOption, IncidentOption];
  fixSnippetLabel: string;
  fixSnippet: string;
  postMortem: string;
}

export const INCIDENT_LABS: IncidentLab[] = [
  // ==================== JCL (8: 2 existing fixed + 6 new) ====================
  {
    id: 'lab-jcl-1',
    moduleId: 'jcl',
    level: 'starter',
    timeStamp: '02:14 AM',
    title: 'BILLDLY02 Abends with S013-20',
    severity: 'SEV-2',
    brief: 'A newly deployed billing extract fails during QSAM OPEN before writing a single row. Operations escalated the DD statement.',
    artifactLabel: 'JESJCL · BILLDLY02',
    lang: 'jcl',
    code: `//BILLDLY  JOB (ACCT),'BILLING',CLASS=A,MSGCLASS=X
//STEP01   EXEC PGM=BILLEXTR
//INFILE   DD DSN=PROD.BILL.INPUT,DISP=SHR
//OUTFILE  DD DSN=PROD.BILL.OUT(+1),DISP=(NEW,CATLG,DELETE),
//            SPACE=(CYL,(20,10),RLSE),
//            DCB=(RECFM=FB,LRECL=120,BLKSIZE=27900)
//SYSOUT   DD SYSOUT=*`,
    suspectLine: 6,
    suspectPrompt: 'Tap the exact line causing S013-20 on OPEN.',
    suspectHint: 'Check whether BLKSIZE divides evenly by LRECL for RECFM=FB.',
    suspectExplain: '27900 ÷ 120 = 232.5 (not an integer). IBM z/OS requires FB BLKSIZE to be an exact multiple of LRECL (e.g., 27960 = 233 × 120 for 3390 half-track).',
    fixPrompt: 'Choose the cleanest production fix:',
    options: [
      {
        label: 'Set BLKSIZE=0 (System-Determined)',
        detail: 'Let SMS/z/OS pick the optimal exact multiple (27960 on 3390)',
        isCorrect: true,
        feedback: 'Correct! BLKSIZE=0 eliminates manual arithmetic bugs and picks optimal half-track blocking automatically.',
      },
      {
        label: 'Change RECFM=FB to RECFM=U',
        detail: 'Switch dataset to undefined record format',
        isCorrect: false,
        feedback: 'RECFM=U is for load modules/program objects and breaks fixed-block downstream COBOL/DFSORT readers.',
      },
      {
        label: 'Increase SPACE to CYL,(50,25)',
        detail: 'Allocate more cylinders',
        isCorrect: false,
        feedback: 'S013-20 is a DCB geometry error during OPEN, not a space shortage (SB37/SD37/SE37).',
      },
    ],
    fixSnippetLabel: 'FIXED DD · SYSTEM-DETERMINED BLKSIZE',
    fixSnippet: `//OUTFILE  DD DSN=PROD.BILL.OUT(+1),DISP=(NEW,CATLG,DELETE),
//            SPACE=(CYL,(20,10),RLSE),
//            DCB=(RECFM=FB,LRECL=120,BLKSIZE=0)`,
    postMortem: 'Avoid hardcoding BLKSIZE on new DASD datasets; code BLKSIZE=0 (or omit it under SMS) so z/OS selects an exact optimal multiple.',
  },
  {
    id: 'lab-jcl-2',
    moduleId: 'jcl',
    level: 'senior',
    timeStamp: '03:52 AM',
    title: 'Restart Fails After Passed Temp File',
    severity: 'SEV-1',
    brief: 'STEP03 failed with SB37. On-call restarted the job with RESTART=STEP03 and it immediately failed locating STEP02 output.',
    artifactLabel: 'JESJCL · RECONJOB',
    lang: 'jcl',
    code: `//RECONJOB JOB (FIN),'RECON',RESTART=STEP03
//STEP01   EXEC PGM=PREPEXTR
//WORKDD   DD DSN=&&SORTWORK,DISP=(NEW,PASS),SPACE=(CYL,(40,20))
//STEP02   EXEC PGM=SORT
//SORTIN   DD DSN=*.STEP01.WORKDD,DISP=(OLD,PASS)
//SORTOUT  DD DSN=&&SRTOUT,DISP=(NEW,PASS),SPACE=(CYL,(40,20))
//STEP03   EXEC PGM=POSTLEDG
//INFILE   DD DSN=*.STEP02.SORTOUT,DISP=(OLD,DELETE)`,
    suspectLine: 6,
    suspectPrompt: 'Tap the STEP02 DD that vanished when the job restarted at STEP03.',
    suspectHint: 'Temporary datasets (&&SRTOUT) with DISP=PASS do not survive across job restarts.',
    suspectExplain: 'Passed temporary datasets (&&SRTOUT) are automatically deleted when the failing job terminates, so RESTART=STEP03 cannot resolve *.STEP02.SORTOUT.',
    fixPrompt: 'How do you make this job safely restartable in production?',
    options: [
      {
        label: 'Catalog STEP02 output as a permanent/GDG dataset',
        detail: 'Persist with DISP=(NEW,CATLG,DELETE) so restarts re-read cleanly',
        isCorrect: true,
        feedback: 'Exact! Cataloged handoffs survive abends and integrate cleanly with CA 11 / Control-R restarts.',
      },
      {
        label: 'Add TYPRUN=SCAN to the JOB card',
        detail: 'Syntax-check JCL before restarting',
        isCorrect: false,
        feedback: 'TYPRUN=SCAN performs syntax checks only and executes zero steps.',
      },
      {
        label: 'Remove RLSE from SPACE=',
        detail: 'Keep unused space allocated',
        isCorrect: false,
        feedback: 'RLSE only trims unused tracks at CLOSE; temporary datasets still disappear at job end.',
      },
    ],
    fixSnippetLabel: 'RESTART-SAFE HANDOFF',
    fixSnippet: `//STEP02   EXEC PGM=SORT
//SORTOUT  DD DSN=PROD.RECON.SORTED(+1),DISP=(NEW,CATLG,DELETE),
//            SPACE=(CYL,(80,40),RLSE),VOL=(,,,5)`,
    postMortem: 'Avoid &&TEMP + DISP=PASS across restart checkpoints in SLA-critical batch chains; catalog intermediate outputs instead.',
  },
  {
    id: 'lab-jcl-3',
    moduleId: 'jcl',
    level: 'starter',
    timeStamp: '01:40 AM',
    title: 'GDG Cleanup Step Fails with IEF286I / JCL Error',
    severity: 'SEV-2',
    brief: 'A housekeeping step targeting a brand-new (+1) GDG generation fails allocation because DISP=OLD requires an already-existing dataset.',
    artifactLabel: 'JESJCL · CLEANJOB',
    lang: 'jcl',
    code: `//CLEANJOB JOB (OPS),'CLEANUP',CLASS=A,MSGCLASS=X
//STEP01   EXEC PGM=IEFBR14
//DELDD    DD DSN=PROD.CUST.DAILY(+1),
//            DISP=(OLD,DELETE,DELETE),
//            SPACE=(TRK,(1,0)),UNIT=SYSDA`,
    suspectLine: 4,
    suspectPrompt: 'Tap the line violating IBM JCL GDG disposition rules.',
    suspectHint: 'Can you code DISP=OLD on a non-existent (+1) GDG generation?',
    suspectExplain: 'Per IBM z/OS MVS JCL Reference, DISP=OLD requires an existing dataset, so (+1) fails allocation (IEF286I / dataset not found). Note: DISP=(MOD,DELETE,DELETE) IS valid on (+1), and IEF653I is just informational symbolic substitution.',
    fixPrompt: 'Select the valid IBM JCL pattern:',
    options: [
      {
        label: 'Use DISP=(NEW,DELETE,DELETE) for (+1) (or MOD), and reserve OLD strictly for (0)/(-1)',
        detail: 'NEW is explicit and clearest when allocating a brand-new generation',
        isCorrect: true,
        feedback: 'Verified! (+1) requires NEW (or MOD, which z/OS treats as NEW if absent); OLD only works on existing generations like (0) or (-1).',
      },
      {
        label: 'Change PGM=IEFBR14 to PGM=IEBGENER',
        detail: 'Swap utility program',
        isCorrect: false,
        feedback: 'Allocation fails before any program executes—utility choice does not fix invalid GDG DISP=OLD.',
      },
      {
        label: 'Add COND=(0,EQ) to STEP01',
        detail: 'Skip step conditionally',
        isCorrect: false,
        feedback: 'JCL disposition/allocation checks fail or bypass improperly—fix the DISP instead.',
      },
    ],
    fixSnippetLabel: 'VALID GDG DISPOSITION',
    fixSnippet: `//STEP01   EXEC PGM=IEFBR14
//ALLOCDEL DD DSN=PROD.CUST.DAILY(+1),
//            DISP=(NEW,DELETE,DELETE),
//            SPACE=(TRK,(1,0)),UNIT=SYSDA`,
    postMortem: 'Use explicit DISP=(NEW,CATLG,DELETE) or (NEW,DELETE,DELETE) for (+1). Reserve OLD for existing generations like (0) or (-1).',
  },
  {
    id: 'lab-jcl-4',
    moduleId: 'jcl',
    level: 'starter',
    timeStamp: '11:55 PM',
    title: 'STEP02 Skips Unexpectedly on RC=4 Warning',
    severity: 'SEV-2',
    brief: 'STEP01 returned RC=4 (minor empty-section warning). Operations expected STEP02 to run, yet JESMSGLG reports STEP02 was FLUSHED!',
    artifactLabel: 'JESJCL · WARNFLOW',
    lang: 'jcl',
    code: `//WARNFLOW JOB (FIN),'NIGHTLY',CLASS=A,MSGCLASS=X
//STEP01   EXEC PGM=EXTRWARN   //* Ended with RC=4
//STEP02   EXEC PGM=POSTCALC,COND=(4,LE)
//SYSOUT   DD SYSOUT=*`,
    suspectLine: 3,
    suspectPrompt: 'Tap the line causing RC=4 to bypass STEP02.',
    suspectHint: 'Evaluate (4 <= 4) from left to right.',
    suspectExplain: 'COND=(4,LE) tests whether 4 <= STEP01.RC. Since 4 <= 4 is TRUE, z/OS bypasses STEP02 on RC=4! Only RC=0..3 would run.',
    fixPrompt: 'Which change runs STEP02 for RC=0..4 and skips on RC>=8?',
    options: [
      {
        label: 'Use COND=(4,LT) or IF (STEP01.RC <= 4) THEN',
        detail: '4 < 4 is FALSE (runs); 4 < 8 is TRUE (skips)',
        isCorrect: true,
        feedback: 'Exact! Replacing LE with LT—or using explicit IF/THEN/ENDIF—makes the RC=4 warning pass through.',
      },
      {
        label: 'Change COND=(4,LE) to COND=(0,LT)',
        detail: 'Test 0 < previous RC',
        isCorrect: false,
        feedback: '0 < 4 is TRUE—that would bypass STEP02 on ANY non-zero RC, including warnings.',
      },
      {
        label: 'Change MSGCLASS=X to MSGCLASS=A',
        detail: 'Route SYSOUT to another class',
        isCorrect: false,
        feedback: 'MSGCLASS controls spool routing only and has zero effect on step condition codes.',
      },
    ],
    fixSnippetLabel: 'CLEAR IF/THEN/ENDIF LOGIC',
    fixSnippet: `//CHK      IF (STEP01.RC <= 4 AND NOT ABEND) THEN
//STEP02   EXEC PGM=POSTCALC
//         ENDIF`,
    postMortem: 'Prefer IF/THEN/ENDIF over COND= in modern JCL—it eliminates inverted left-to-right boolean traps at 2 AM.',
  },
  {
    id: 'lab-jcl-5',
    moduleId: 'jcl',
    level: 'mid',
    timeStamp: '02:05 AM',
    title: 'SD37 Space Failure on Month-End Spike',
    severity: 'SEV-2',
    brief: 'A monthly statement archive ran fine all quarter, then abended with SD37 on December volume peak right after filling its primary extent.',
    artifactLabel: 'JESYSMSG · STMTARCH',
    lang: 'jcl',
    code: `//STMTARCH JOB (DOC),'ARCHIVE',CLASS=A,MSGCLASS=X
//STEP01   EXEC PGM=WRITARCH
//OUTARCH  DD DSN=PROD.STMT.DEC(+1),DISP=(NEW,CATLG,DELETE),
//            SPACE=(CYL,(30),RLSE),
//            DCB=(RECFM=VB,LRECL=4096,BLKSIZE=0)`,
    suspectLine: 4,
    suspectPrompt: 'Tap the DD parameter triggering SD37 immediately past 30 cylinders.',
    suspectHint: 'Look at the SPACE= primary and secondary subparameters.',
    suspectExplain: 'SPACE=(CYL,(30),RLSE) specifies NO secondary allocation (equivalent to 0). As soon as primary 30 CYL filled, z/OS threw SD37.',
    fixPrompt: 'Choose the right fix for seasonal growth:',
    options: [
      {
        label: 'Add secondary extent & multi-volume: SPACE=(CYL,(60,30),RLSE),VOL=(,,,5)',
        detail: 'Handles spikes cleanly and releases unused cylinders at close',
        isCorrect: true,
        feedback: 'Clean fix! Secondary allocation prevents SD37, RLSE frees waste, and VOL=(,,,5) cushions against single-volume SB37.',
      },
      {
        label: 'Remove RLSE from SPACE=',
        detail: 'Stop releasing unused space',
        isCorrect: false,
        feedback: 'RLSE executes only at CLOSE—it does not add secondary extents during WRITE.',
      },
      {
        label: 'Switch DISP=NEW to DISP=SHR',
        detail: 'Open in shared mode',
        isCorrect: false,
        feedback: 'A new GDG (+1) cannot use DISP=SHR and fails JCL Conversion.',
      },
    ],
    fixSnippetLabel: 'ELASTIC SPACE + MULTI-VOLUME',
    fixSnippet: `//OUTARCH  DD DSN=PROD.STMT.DEC(+1),DISP=(NEW,CATLG,DELETE),
//            SPACE=(CYL,(60,30),RLSE),VOL=(,,,5),
//            DCB=(RECFM=VB,LRECL=4096,BLKSIZE=0)`,
    postMortem: 'Always code realistic secondary extents on variable-volume outputs; pair with multi-volume or SMS DATACLAS for month-end peaks.',
  },
  {
    id: 'lab-jcl-6',
    moduleId: 'jcl',
    level: 'mid',
    timeStamp: '04:30 AM',
    title: 'STEP03 Calls Wrong Load Module (S806)',
    severity: 'SEV-2',
    brief: 'A job defines JOBLIB pointing to PROD.LOADLIB, yet STEP03 fails with S806 saying helper module UTILV2 was not found!',
    artifactLabel: 'JESJCL · BATCHRUN',
    lang: 'jcl',
    code: `//BATCHRUN JOB (APP),'RUN',CLASS=A,MSGCLASS=X
//JOBLIB   DD DSN=PROD.LOADLIB,DISP=SHR
//STEP03   EXEC PGM=MAINAPP
//STEPLIB  DD DSN=APP.PATCH.LOADLIB,DISP=SHR
//SYSOUT   DD SYSOUT=*`,
    suspectLine: 4,
    suspectPrompt: 'Tap the line hiding PROD.LOADLIB from STEP03.',
    suspectHint: 'How does STEPLIB interact with JOBLIB in IBM z/OS?',
    suspectExplain: 'Per IBM z/OS JCL rules, coding STEPLIB on a step COMPLETELY overrides JOBLIB for that step—JOBLIB is NOT searched automatically!',
    fixPrompt: 'How do you keep APP.PATCH.LOADLIB first while still finding PROD.LOADLIB?',
    options: [
      {
        label: 'Concatenate PROD.LOADLIB right beneath APP.PATCH.LOADLIB in STEPLIB',
        detail: 'Overrides remain first in search order while falling back to PROD',
        isCorrect: true,
        feedback: 'Spot on! Explicit DD concatenation puts patch modules first and retains PROD.LOADLIB.',
      },
      {
        label: 'Move JOBLIB below STEP03',
        detail: 'Place JOBLIB after EXEC',
        isCorrect: false,
        feedback: 'Illegal JCL! JOBLIB must appear between the JOB card and the first EXEC statement.',
      },
      {
        label: 'Increase REGION=0M on JOB',
        detail: 'Grant more virtual memory',
        isCorrect: false,
        feedback: 'S806 is a missing load module (not an S80A/S878 virtual storage shortage).',
      },
    ],
    fixSnippetLabel: 'CONCATENATED STEPLIB',
    fixSnippet: `//STEPLIB  DD DSN=APP.PATCH.LOADLIB,DISP=SHR
//         DD DSN=PROD.LOADLIB,DISP=SHR`,
    postMortem: 'Whenever a step defines STEPLIB, remember it replaces JOBLIB entirely for that step unless you concatenate both.',
  },
  {
    id: 'lab-jcl-7',
    moduleId: 'jcl',
    level: 'mid',
    timeStamp: '01:18 AM',
    title: 'New Environment Job Fails with S913',
    severity: 'SEV-1',
    brief: 'A cloned nightly job submitted under new functional ID SVCPAY2 abends with S913 + console message ICH408I on OPEN.',
    artifactLabel: 'JESMSGLG · SVCPAY2',
    lang: 'jcl',
    code: `IEF450I PAYCLONE STEP01 - ABEND=S913 U0000 REASON=00000038
ICH408I USER(SVCPAY2 ) GROUP(PAYGRP  ) NAME(PAY SVC ACCT)
  PROD.PAY.MASTER.FLAT CL(DATASET ) VOL(SMS042)
  INSUFFICIENT ACCESS AUTHORITY
  ACCESS INTENT(UPDATE )  ACCESS ALLOWED(READ   )`,
    suspectLine: 5,
    suspectPrompt: 'Tap the ICH408I line revealing the exact authorization gap.',
    suspectHint: 'Compare ACCESS INTENT vs ACCESS ALLOWED.',
    suspectExplain: 'S913-38 is a non-VSAM RACF authorization failure (VSAM auth failures report IEC161I 040): SVCPAY2 only holds READ access on PROD.PAY.MASTER.FLAT, but STEP01 opened it for UPDATE.',
    fixPrompt: 'Choose the compliant enterprise remediation:',
    options: [
      {
        label: 'Request least-privilege UPDATE permit for SVCPAY2 via IAM/RACF (or open INPUT if read-only)',
        detail: 'Match program open intent with approved RACF group profile',
        isCorrect: true,
        feedback: 'Verified! Either remove unnecessary UPDATE intent in COBOL/JCL or grant approved group-level UPDATE access.',
      },
      {
        label: 'Hardcode a teammate’s personal USER= on the JOB card',
        detail: 'Borrow elevated personal credentials',
        isCorrect: false,
        feedback: 'Major security/compliance violation—breaks least-privilege and non-repudiation audit trails.',
      },
      {
        label: 'Change DISP=SHR to DISP=NEW',
        detail: 'Try recreating the master file',
        isCorrect: false,
        feedback: 'Fails with duplicate dataset error and risks destroying production data.',
      },
    ],
    fixSnippetLabel: 'CHECK OPEN INTENT FIRST',
    fixSnippet: `* Read-only step? Change OPEN I-O -> OPEN INPUT
* Needs write? Submit approved RACF permit:
  PERMIT 'PROD.PAY.MASTER.FLAT' ID(PAYGRP) ACCESS(UPDATE)`,
    postMortem: 'ICH408I in JESMSGLG always pinpoints the exact USERID, resource profile, intent, and allowed access for S913 triage.',
  },
  {
    id: 'lab-jcl-8',
    moduleId: 'jcl',
    level: 'senior',
    timeStamp: '05:10 AM',
    title: 'DFSORT Abends with S878 / Out of Space',
    severity: 'SEV-1',
    brief: 'A 40M-row sort step started failing with S878 under a restrictive REGION=4M after adding a wider OUTREC.',
    artifactLabel: 'JESJCL · BIGSORT',
    lang: 'jcl',
    code: `//BIGSORT  JOB (BI),'EXTRACT',CLASS=A,MSGCLASS=X
//STEP01   EXEC PGM=SORT,REGION=4M
//SORTIN   DD DSN=PROD.TXN.FULL,DISP=SHR
//SORTOUT  DD DSN=PROD.TXN.OUT(+1),DISP=(NEW,CATLG,DELETE),
//            SPACE=(CYL,(200,100),RLSE),VOL=(,,,8)
//SYSIN    DD *
  SORT FIELDS=(1,16,CH,A)`,
    suspectLine: 2,
    suspectPrompt: 'Tap the line starving virtual storage for DFSORT.',
    suspectHint: 'Which parameter caps virtual memory allocated via GETMAIN?',
    suspectExplain: 'REGION=4M caps virtual storage severely, causing GETMAIN to fail with S878 when DFSORT allocates sort buffers and work control blocks.',
    fixPrompt: 'Choose the best tuning fix (plus sort efficiency):',
    options: [
      {
        label: 'Raise REGION (e.g., REGION=0M/64M) & filter early with INCLUDE/INREC',
        detail: 'Restores buffer memory and shrinks sort work volume',
        isCorrect: true,
        feedback: 'Sharp senior answer! Adequate REGION fixes S878 while INCLUDE/INREC cuts CPU and SORTWK I/O.',
      },
      {
        label: 'Add BLKSIZE=120 on SORTOUT',
        detail: 'Force tiny unblocked output records',
        isCorrect: false,
        feedback: 'Destroys I/O throughput and does not resolve GETMAIN memory exhaustion.',
      },
      {
        label: 'Change PGM=SORT to PGM=IEFBR14',
        detail: 'Replace sort with dummy branch',
        isCorrect: false,
        feedback: 'IEFBR14 performs no sorting and outputs zero records.',
      },
    ],
    fixSnippetLabel: 'OPTIMIZED DFSORT STEP',
    fixSnippet: `//STEP01   EXEC PGM=SORT,REGION=0M
//SYSIN    DD *
  INCLUDE COND=(17,1,CH,EQ,C'A')
  SORT FIELDS=(1,16,CH,A)
  OPTION DYNALLOC=(SYSDA,12)`,
    postMortem: 'On S80A/S878 in DFSORT or large COBOL jobs, check REGION against site IEFUSI exits and trim unneeded bytes early via INREC.',
  },

  // ==================== COBOL (7: 2 existing fixed + 5 new) ====================
  {
    id: 'lab-cobol-1',
    moduleId: 'cobol',
    level: 'starter',
    timeStamp: '01:05 AM',
    title: 'Payroll Stops After Employee #1',
    severity: 'SEV-2',
    brief: 'A refactored tax subprogram calculates employee #1 correctly—then the entire nightly payroll driver exits cleanly with RC=0!',
    artifactLabel: 'COBOL · TAXCALC SUBPROGRAM',
    lang: 'cobol',
    code: `PROCEDURE DIVISION USING LS-EMP-REC, LS-TAX-OUT.
    MOVE ZEROS TO LS-TAX-OUT
    IF LS-GROSS > 0
       COMPUTE LS-TAX-OUT ROUNDED = LS-GROSS * LS-RATE
    END-IF
    STOP RUN.`,
    suspectLine: 6,
    suspectPrompt: 'Tap the single statement terminating the calling driver program.',
    suspectHint: 'Which exit verb shuts down the entire COBOL run unit?',
    suspectExplain: 'Per IBM Enterprise COBOL rules, STOP RUN inside a called subprogram terminates the ENTIRE run unit (including the caller) right after employee #1.',
    fixPrompt: 'Pick the safe subprogram exit statement:',
    options: [
      {
        label: 'Replace STOP RUN with GOBACK',
        detail: 'Returns control cleanly to the caller (or OS if main)',
        isCorrect: true,
        feedback: 'Nailed it! GOBACK returns cleanly to callers and works safely even if executed standalone.',
      },
      {
        label: 'Add ON SIZE ERROR to COMPUTE',
        detail: 'Trap arithmetic overflow',
        isCorrect: false,
        feedback: 'Helpful defensively, but does not stop STOP RUN from terminating the driver.',
      },
      {
        label: 'Move LS-TAX-OUT to LOCAL-STORAGE',
        detail: 'Re-initialize per invocation',
        isCorrect: false,
        feedback: 'LINKAGE items must remain in LINKAGE SECTION; does not fix premature run-unit termination.',
      },
    ],
    fixSnippetLabel: 'CLEAN SUBPROGRAM RETURN',
    fixSnippet: `    COMPUTE LS-TAX-OUT ROUNDED = LS-GROSS * LS-RATE
            ON SIZE ERROR MOVE ZEROS TO LS-TAX-OUT
    END-COMPUTE
    GOBACK.`,
    postMortem: 'Code review gate: NEVER allow STOP RUN in shared subprograms—standardize on GOBACK.',
  },
  {
    id: 'lab-cobol-2',
    moduleId: 'cobol',
    level: 'senior',
    timeStamp: '04:18 AM',
    title: 'Random S0C7 on Record #4,812',
    severity: 'SEV-1',
    brief: 'A 3-year-old batch feed suddenly abends with S0C7/U4038. Dump offset points straight to the ADD verb in the detail loop.',
    artifactLabel: 'COBOL · FEEPROC + INPUT LAYOUT',
    lang: 'cobol',
    code: `05 IN-FEE-RAW         PIC X(7).
05 IN-FEE-NUM REDEFINES IN-FEE-RAW PIC S9(5)V99.
05 WS-FEE-PACKED      PIC S9(5)V99 COMP-3.
...
   MOVE IN-FEE-NUM TO WS-FEE-PACKED
   ADD  WS-FEE-PACKED TO WS-TOTAL-FEES.`,
    suspectLine: 5,
    suspectPrompt: 'Tap the unchecked line moving untrusted bytes into COMP-3.',
    suspectHint: 'Which statement blindly copies raw redefined bytes without validating numeric contents?',
    suspectExplain: 'Moving unvalidated IN-FEE-NUM bytes (e.g., spaces X"40") into COMP-3 feeds invalid packed nibbles into ADD, raising S0C7.',
    fixPrompt: 'Select the IBM-exact validation fix (preserving signed overpunch values!):',
    options: [
      {
        label: 'Test IF IN-FEE-NUM NUMERIC before moving to COMP-3',
        detail: 'Checks valid digits AND signed overpunch nibbles (unlike PIC X NUMERIC!)',
        isCorrect: true,
        feedback: 'Principal-level precision! Testing the PIC S9 numeric item accepts valid signed values while rejecting spaces/alpha garbage.',
      },
      {
        label: 'Change COMP-3 to COMP-1 floating point',
        detail: 'Switch currency to float',
        isCorrect: false,
        feedback: 'Never use float for currency—rounding drift plus still fails on corrupt non-numeric input.',
      },
      {
        label: 'Compile with NOSSRANGE',
        detail: 'Disable bounds checks',
        isCorrect: false,
        feedback: 'SSRANGE guards table subscripts (S0C4), not invalid packed decimal data (S0C7).',
      },
    ],
    fixSnippetLabel: 'SIGN-SAFE NUMERIC GUARD',
    fixSnippet: `IF IN-FEE-NUM NUMERIC
   MOVE IN-FEE-NUM TO WS-FEE-PACKED
   ADD WS-FEE-PACKED TO WS-TOTAL-FEES
ELSE
   PERFORM 9100-WRITE-REJECT-REC
END-IF.`,
    postMortem: 'Nuance worth remembering: testing a PIC X field with NUMERIC rejects valid negative EBCDIC overpunches; test the redefined PIC S9 field instead.',
  },
  {
    id: 'lab-cobol-3',
    moduleId: 'cobol',
    level: 'starter',
    timeStamp: '02:02 AM',
    title: 'QSAM Job Fails OPEN with File Status 39',
    severity: 'SEV-2',
    brief: 'A sequential file read ran in QA, then aborted immediately on OPEN INPUT in PROD with FILE STATUS 39.',
    artifactLabel: 'COBOL FD · CUSTOUT (PROD LRECL=120)',
    lang: 'cobol',
    code: `FD CUST-FILE
   RECORDING MODE IS F
   BLOCK CONTAINS 0 RECORDS.
01 CUST-REC.
   05 CUST-ID      PIC X(10).
   05 CUST-NAME    PIC X(40).
   05 CUST-FILLER  PIC X(50).`,
    suspectLine: 7,
    suspectPrompt: 'Tap the line causing the 100-byte vs 120-byte File Status 39 conflict.',
    suspectHint: 'Add up CUST-ID + CUST-NAME + CUST-FILLER!',
    suspectExplain: '10 + 40 + 50 = 100 bytes in the COBOL FD, conflicting with the physical PROD dataset LRECL=120—official IBM File Status 39 (attribute mismatch).',
    fixPrompt: 'Pick the safe fix:',
    options: [
      {
        label: 'Align the COBOL copybook/FD layout to 120 bytes (matching prod catalog) & recompile',
        detail: 'Check if a copybook change added 20 bytes that missed recompilation',
        isCorrect: true,
        feedback: 'Exact! Always reconcile FD length, RECORDING MODE, and VSAM key specs with the actual dataset definition.',
      },
      {
        label: 'Ignore FS 39 and continue issuing READs',
        detail: 'Skip the OPEN check',
        isCorrect: false,
        feedback: 'OPEN failed completely—subsequent READs fail with FS 47/46 and process zero valid data.',
      },
      {
        label: 'Hardcode BLKSIZE=100 in JCL',
        detail: 'Override block size',
        isCorrect: false,
        feedback: 'Does not change the physical dataset LRECL=120 label mismatch against the 100-byte FD.',
      },
    ],
    fixSnippetLabel: 'ALIGNED 120-BYTE FD',
    fixSnippet: `01 CUST-REC.
   05 CUST-ID      PIC X(10).
   05 CUST-NAME    PIC X(40).
   05 CUST-FILLER  PIC X(70).  * Total = 120 bytes`,
    postMortem: 'File Status 39 means FD/SELECT attributes disagree with the dataset catalog (organization, RECFM, LRECL, or VSAM key offset/length).',
  },
  {
    id: 'lab-cobol-4',
    moduleId: 'cobol',
    level: 'mid',
    timeStamp: '03:11 AM',
    title: 'Zero-Group Average Crashes with S0CB',
    severity: 'SEV-2',
    brief: 'A branch summary report crashes with S0CB (Decimal Divide Exception) only when a closed branch has zero transactions.',
    artifactLabel: 'COBOL · BRANCHRPT',
    lang: 'cobol',
    code: `   IF WS-BR-CURR NOT = WS-BR-PREV
      MOVE WS-BR-CNT TO WS-DIS-CNT
      DIVIDE WS-BR-SUM BY WS-BR-CNT
             GIVING WS-BR-AVG ROUNDED
      PERFORM 4000-PRINT-SUBTOTAL
      INITIALIZE WS-BR-SUM WS-BR-CNT
   END-IF.`,
    suspectLine: 3,
    suspectPrompt: 'Tap the unguarded arithmetic line causing S0CB.',
    suspectHint: 'What happens if WS-BR-CNT is ZERO on DIVIDE?',
    suspectExplain: 'When a branch had 0 rows (or on first header break before accumulating), WS-BR-CNT=0 triggers hardware Decimal Divide Exception (S0CB).',
    fixPrompt: 'Choose the cleanest fix:',
    options: [
      {
        label: 'Guard with IF WS-BR-CNT > ZERO and add ON SIZE ERROR fallback',
        detail: 'Prevents divide-by-zero AND traps quotient overflow safely',
        isCorrect: true,
        feedback: 'Clean and idiomatic! Guarding the divisor explicitly handles empty groups gracefully.',
      },
      {
        label: 'Initialize WS-BR-CNT to 1 after each break',
        detail: 'Force denominator to at least 1',
        isCorrect: false,
        feedback: 'Corrupts counts and averages silently across every branch report!',
      },
      {
        label: 'Compile with TRUNC(BIN)',
        detail: 'Switch binary truncation mode',
        isCorrect: false,
        feedback: 'TRUNC controls COMP binary stores, not divide-by-zero hardware interrupts.',
      },
    ],
    fixSnippetLabel: 'GUARDED DIVIDE',
    fixSnippet: `IF WS-BR-CNT > ZERO
   DIVIDE WS-BR-SUM BY WS-BR-CNT
          GIVING WS-BR-AVG ROUNDED
          ON SIZE ERROR MOVE ZEROS TO WS-BR-AVG
   END-DIVIDE
ELSE
   MOVE ZEROS TO WS-BR-AVG
END-IF.`,
    postMortem: 'Every DIVIDE / COMPUTE "/" needs an explicit non-zero divisor check AND ON SIZE ERROR if the target field could overflow.',
  },
  {
    id: 'lab-cobol-5',
    moduleId: 'cobol',
    level: 'mid',
    timeStamp: '01:50 AM',
    title: 'Table Lookup Corrupts Memory (S0C4)',
    severity: 'SEV-1',
    brief: 'A lookup loop compiled with NOSSRANGE abends intermittently with S0C4 after a partner added a 105th state/territory code.',
    artifactLabel: 'COBOL · RATELOOKUP',
    lang: 'cobol',
    code: `01 WS-RATE-TBL.
   05 WS-ENTRY OCCURS 100 TIMES INDEXED BY IDX-1.
      10 WS-CODE  PIC X(3).
      10 WS-RATE  PIC S9V999 COMP-3.
...
   MOVE 1 TO WS-I
   PERFORM UNTIL WS-CODE(WS-I) = IN-CODE OR WS-FOUND = 'Y'
      ADD 1 TO WS-I
   END-PERFORM.`,
    suspectLine: 7,
    suspectPrompt: 'Tap the loop condition missing an upper-bound stop.',
    suspectHint: 'What happens if IN-CODE is NOT in the 100-entry table?',
    suspectExplain: 'Without WS-I > 100 (or using SEARCH ... AT END), the loop walks past byte 100 straight into adjacent working-storage and unallocated pages (S0C4)!',
    fixPrompt: 'Select the safest production table lookup:',
    options: [
      {
        label: 'Add upper bound check (WS-I > 100) or use SEARCH / SEARCH ALL with AT END',
        detail: 'Plus enable SSRANGE during DEV/QA testing',
        isCorrect: true,
        feedback: 'Verified! SEARCH AT END (or bounded loop) prevents out-of-bounds memory walks cleanly.',
      },
      {
        label: 'Ignore the missing code by initializing WS-RATE to 0',
        detail: 'Zero out table values',
        isCorrect: false,
        feedback: 'Does not stop WS-I from walking past index 100 into unrelated memory.',
      },
      {
        label: 'Increase REGION to 0M',
        detail: 'Allocate all virtual storage',
        isCorrect: false,
        feedback: 'An unbounded loop will still walk into invalid/protected addresses and abend S0C4.',
      },
    ],
    fixSnippetLabel: 'BOUNDED SEARCH WITH AT END',
    fixSnippet: `SET IDX-1 TO 1
SEARCH WS-ENTRY
   AT END PERFORM 9100-CODE-NOT-FOUND
   WHEN WS-CODE(IDX-1) = IN-CODE
      MOVE WS-RATE(IDX-1) TO WS-OUT-RATE
END-SEARCH.`,
    postMortem: 'Compile with SSRANGE in non-prod test suites to catch every out-of-bounds subscript before production exposure.',
  },
  {
    id: 'lab-cobol-6',
    moduleId: 'cobol',
    level: 'senior',
    timeStamp: '09:40 AM',
    title: 'CICS Online Task Fails With AEIM / Unhandled NOTFND',
    severity: 'SEV-2',
    brief: 'A customer lookup CICS transaction abends the terminal session with AEIM whenever a user enters an unknown account ID.',
    artifactLabel: 'CICS-COBOL · ACCTINQ',
    lang: 'cobol',
    code: `EXEC CICS READ
     FILE('ACCTFILE')
     INTO(WS-ACCT-REC)
     RIDFLD(WS-REQ-ID)
END-EXEC.
MOVE WS-ACCT-NAME TO MAP-NAMEO.`,
    suspectLine: 1,
    suspectPrompt: 'Tap the CICS command missing explicit RESP() error handling.',
    suspectHint: 'What happens in CICS when NOTFND (EIBRESP=13) fires without RESP or HANDLE CONDITION?',
    suspectExplain: 'Without RESP(WS-RESP), CICS treats NOTFND (EIBRESP=13) as unhandled and abends the task with AEIM! (AEIN is DUPREC=14.)',
    fixPrompt: 'Choose the modern IBM-recommended CICS error handling:',
    options: [
      {
        label: 'Add RESP(WS-RESP) RESP2(WS-RESP2) and check DFHRESP(NORMAL) / DFHRESP(NOTFND)',
        detail: 'Return a friendly screen/API message instead of abending',
        isCorrect: true,
        feedback: 'Modern CICS standard! Structured RESP checks replace fragile legacy HANDLE CONDITION GOTO flows.',
      },
      {
        label: 'Wrap the program in STOP RUN',
        detail: 'Exit on missing record',
        isCorrect: false,
        feedback: 'Illegal/dangerous under CICS—use EXEC CICS RETURN instead of STOP RUN.',
      },
      {
        label: 'Switch READ to WRITE',
        detail: 'Insert a blank record',
        isCorrect: false,
        feedback: 'Creates phantom customer accounts on typos!',
      },
    ],
    fixSnippetLabel: 'STRUCTURED CICS RESP CHECK',
    fixSnippet: `EXEC CICS READ FILE('ACCTFILE')
     INTO(WS-ACCT-REC) RIDFLD(WS-REQ-ID)
     RESP(WS-RESP) RESP2(WS-RESP2)
END-EXEC.
EVALUATE WS-RESP
   WHEN DFHRESP(NORMAL) MOVE WS-ACCT-NAME TO MAP-NAMEO
   WHEN DFHRESP(NOTFND) MOVE 'ACCOUNT NOT FOUND' TO MAP-MSGO
   WHEN OTHER           PERFORM 9900-LOG-CICS-ERR
END-EVALUATE.`,
    postMortem: 'Always specify RESP() on every EXEC CICS command and keep programs compiled with RENT for safe multi-task sharing.',
  },
  {
    id: 'lab-cobol-7',
    moduleId: 'cobol',
    level: 'senior',
    timeStamp: '03:25 AM',
    title: 'COMP Binary Truncates Length at 9,999',
    severity: 'SEV-2',
    brief: 'A CICS interface using PIC 9(4) COMP (expecting up to 30,000 bytes) suddenly wraps values above 9,999 after compiling with TRUNC(STD)!',
    artifactLabel: 'COBOL · BINCOUNT (TRUNC=STD)',
    lang: 'cobol',
    code: `05 WS-MSG-LEN   PIC 9(4) COMP.
...
   MOVE 12500 TO WS-MSG-LEN
   * Under TRUNC(STD): stored as 2500! (truncated base-10)
   EXEC CICS WRITEQ TS QUEUE(WS-Q) FROM(WS-BUF)
        LENGTH(WS-MSG-LEN) RESP(WS-RESP) END-EXEC.`,
    suspectLine: 1,
    suspectPrompt: 'Tap the binary declaration losing the 10,000 digit under TRUNC(STD).',
    suspectHint: 'Which USAGE ignores decimal PIC caps and stores the full 2-byte binary range (0..65,535)?',
    suspectExplain: 'Under IBM TRUNC(STD), PIC 9(4) COMP truncates base-10 to 4 decimal digits (12500 → 2500!). Halfword COMP-5 stores full 0..65,535 regardless of TRUNC.',
    fixPrompt: 'Choose the most portable, explicit fix:',
    options: [
      {
        label: 'Declare PIC S9(4) COMP-5 (halfword for CICS LENGTH) or PIC S9(9) COMP-5 for fullword FLENGTH',
        detail: 'Independent of site TRUNC(STD|OPT|BIN) compiler defaults',
        isCorrect: true,
        feedback: 'Principal-grade fix! CICS WRITEQ TS LENGTH requires signed halfword PIC S9(4) COMP-5 (max 32,763); FLENGTH takes fullword S9(9) COMP-5.',
      },
      {
        label: 'Switch to COMP-1 floating point',
        detail: 'Pass float as LENGTH',
        isCorrect: false,
        feedback: 'CICS LENGTH expects an exact binary integer—passing float corrupts the length or fails compilation!',
      },
      {
        label: 'Move WS-MSG-LEN to PIC X(4)',
        detail: 'Store as EBCDIC text',
        isCorrect: false,
        feedback: 'Interpreting EBCDIC digits ("1250") as binary produces a huge invalid length (triggering LENGERR / AEIV).',
      },
    ],
    fixSnippetLabel: 'TRUNC-PROOF NATIVE BINARY',
    fixSnippet: `05 WS-MSG-LEN   PIC S9(4) COMP-5.  * CICS LENGTH halfword (max 32,763)
* For FLENGTH APIs (e.g., Containers):
05 WS-FULL-LEN  PIC S9(9) COMP-5.  * Exact fullword binary`,
    postMortem: 'For CICS lengths, file buffers, and system offsets, prefer COMP-5 so TRUNC(STD) vs TRUNC(OPT) vs TRUNC(BIN) can never silently corrupt values.',
  },

  // ==================== DB2 (7: 2 existing fixed + 5 new) ====================
  {
    id: 'lab-db2-1',
    moduleId: 'db2',
    level: 'starter',
    timeStamp: '01:28 AM',
    title: 'Post-Deploy SQLCODE -818 Outage',
    severity: 'SEV-1',
    brief: 'Right after a midnight promotion, every call to ACCTUPD fails immediately with SQLCODE -818 before executing a single update.',
    artifactLabel: 'SQLCA · DEPLOY LOG',
    lang: 'sql',
    code: `-- Step 1: Precompile ACCTUPD -> CONTOKEN 19C4A02B8F11
-- Step 2: Compile & Link -> PROD.LOADLIB(ACCTUPD) [19C4A02B8F11]
-- Step 3: BIND step skipped in emergency JCL!
-- Runtime SYSPACKAGE CONTOKEN in DB2 = 18B09911AA04
-- SQLCODE: -818 | Precompiler timestamp mismatch`,
    suspectLine: 3,
    suspectPrompt: 'Tap the log line revealing why DB2 threw -818.',
    suspectHint: 'Which token must match between load module and bound Db2 package?',
    suspectExplain: 'Skipping BIND left the prior consistency token (18B09911AA04) inside Db2 while the load module carried the new token (19C4A02B8F11).',
    fixPrompt: 'How do you fix this AND prevent future -818s?',
    options: [
      {
        label: 'Run BIND PACKAGE with matching DBRM and adopt precompiler VERSION(AUTO)',
        detail: 'Matches tokens now and embeds the precompile timestamp so old/new versions coexist',
        isCorrect: true,
        feedback: 'Exact! Precompiler/coprocessor option VERSION(AUTO) lets BIND keep side-by-side versions during rollouts.',
      },
      {
        label: 'Add WITH UR to every SELECT statement',
        detail: 'Switch isolation to Uncommitted Read',
        isCorrect: false,
        feedback: 'Isolation controls locking, not precompile consistency tokens.',
      },
      {
        label: 'Run RUNSTATS on the table',
        detail: 'Refresh catalog statistics',
        isCorrect: false,
        feedback: 'RUNSTATS updates optimizer stats; it does not update package consistency tokens.',
      },
    ],
    fixSnippetLabel: 'PRECOMPILE VERSION(AUTO) + PACKAGE BIND',
    fixSnippet: `/* Set VERSION(AUTO) on precompiler (DSNHPC) / SQL coprocessor! */
BIND PACKAGE(ACCT_COLL) MEMBER(ACCTUPD) -
     OWNER(DB2ADM) QUALIFIER(PROD) -
     VALIDATE(BIND) ACTION(REPLACE)`,
    postMortem: 'Every Db2 precompile stamps a new consistency token—always deploy load module and BIND PACKAGE together via SCM DB2 options.',
  },
  {
    id: 'lab-db2-2',
    moduleId: 'db2',
    level: 'senior',
    timeStamp: '02:47 AM',
    title: 'Batch Cursor Freezes Online CICS',
    severity: 'SEV-1',
    brief: 'A 2M-row interest batch job escalated locks on PROD.ACCOUNT, triggering -911 (00C9008E timeout) across live mobile banking.',
    artifactLabel: 'COBOL-DB2 · INTBATCH',
    lang: 'sql',
    code: `EXEC SQL DECLARE C_INT CURSOR FOR
  SELECT ACCT_ID, BAL FROM PROD.ACCOUNT
   WHERE STATUS = 'A'
END-EXEC.
EXEC SQL OPEN C_INT END-EXEC.
PERFORM UNTIL SQLCODE = +100
  EXEC SQL FETCH C_INT INTO :WS-ID, :WS-BAL END-EXEC
  EXEC SQL UPDATE PROD.ACCOUNT SET BAL = BAL + :WS-INT
           WHERE ACCT_ID = :WS-ID END-EXEC
END-PERFORM.`,
    suspectLine: 1,
    suspectPrompt: 'Tap the cursor line missing WITH HOLD for safe periodic commits.',
    suspectHint: 'Without periodic COMMIT + WITH HOLD, locks build past LOCKMAX and escalate!',
    suspectExplain: 'Holding locks across 2M rows triggers Db2 lock escalation into a TABLE/TABLESPACE lock, timing out online CICS queries (00C9008E).',
    fixPrompt: 'Choose the right concurrency-safe fix:',
    options: [
      {
        label: 'Add WITH HOLD + COMMIT every ~2,000 rows + checkpoint key for -911 recovery',
        detail: 'Releases locks regularly and reopens from checkpoint after any rollback',
        isCorrect: true,
        feedback: 'Textbook Db2 batch pattern! Remember: even WITH HOLD cursors close after a -911 rollback, so checkpoint keys matter.',
      },
      {
        label: 'Change isolation to RR (Repeatable Read)',
        detail: 'Hold locks even tighter',
        isCorrect: false,
        feedback: 'RR worsens contention drastically by locking all qualified rows/pages until commit.',
      },
      {
        label: 'Ignore SQLCODE -911 and continue fetching',
        detail: 'Keep looping after timeout',
        isCorrect: false,
        feedback: 'On -911 Db2 already rolled back the UOW and closed cursors—continuing triggers -501 and silent loss.',
      },
    ],
    fixSnippetLabel: 'WITH HOLD + CHECKPOINT COMMIT',
    fixSnippet: `EXEC SQL DECLARE C_INT CURSOR WITH HOLD FOR
  SELECT ACCT_ID, BAL FROM PROD.ACCOUNT WHERE STATUS = 'A'
END-EXEC.
-- Every 2,000 rows: persist checkpoint ACCT_ID + EXEC SQL COMMIT`,
    postMortem: 'Tune commit frequency against LOCKMAX and online SLAs; inspect SQLERRD(3) / DSNT501I to separate 00C90088 (deadlock) from 00C9008E (timeout).',
  },
  {
    id: 'lab-db2-3',
    moduleId: 'db2',
    level: 'starter',
    timeStamp: '10:08 AM',
    title: 'Customer Search Crashes With SQLCODE -305',
    severity: 'SEV-2',
    brief: '99% of customers load fine, then VIP record #8821 (no middle name stored) abends the lookup service with SQLCODE -305.',
    artifactLabel: 'COBOL-DB2 · CUSTGET',
    lang: 'sql',
    code: `EXEC SQL
  SELECT FIRST_NAME, MID_NAME
    INTO :WS-FIRST, :WS-MID
    FROM PROD.CUSTOMER
   WHERE CUST_ID = :WS-ID
END-EXEC.`,
    suspectLine: 3,
    suspectPrompt: 'Tap the INTO clause missing NULL indicator protection.',
    suspectHint: 'Which nullable column lacked a :HOST-VAR:IND indicator?',
    suspectExplain: 'MID_NAME allows SQL NULL, so returning NULL without an indicator variable (:WS-MID-IND) causes Db2 to abort the fetch with SQLCODE -305.',
    fixPrompt: 'Select the cleanest production fix:',
    options: [
      {
        label: "Add indicator :WS-MID :WS-MID-IND (PIC S9(4) COMP) or COALESCE(MID_NAME, '')",
        detail: 'Check WS-MID-IND < 0 to detect NULL cleanly',
        isCorrect: true,
        feedback: 'Exact! Indicator variables preserve true NULL semantics (distinguishing NULL from blank spaces).',
      },
      {
        label: 'Add WITH UR to the query',
        detail: 'Bypass read locks',
        isCorrect: false,
        feedback: 'Uncommitted Read does not suppress -305 NULL indicator errors.',
      },
      {
        label: 'Catch SQLCODE +100 instead',
        detail: 'Treat as not found',
        isCorrect: false,
        feedback: 'The row exists—SQLCODE is -305, not +100.',
      },
    ],
    fixSnippetLabel: 'NULL-SAFE INDICATOR VARIABLE',
    fixSnippet: `EXEC SQL
  SELECT FIRST_NAME, MID_NAME
    INTO :WS-FIRST, :WS-MID :WS-MID-IND
    FROM PROD.CUSTOMER
   WHERE CUST_ID = :WS-ID
END-EXEC.
IF WS-MID-IND < 0 MOVE SPACES TO WS-MID END-IF.`,
    postMortem: 'Check every nullable column in DCLGEN / SYSIBM.SYSCOLUMNS and code indicator variables (or COALESCE) upfront.',
  },
  {
    id: 'lab-db2-4',
    moduleId: 'db2',
    level: 'starter',
    timeStamp: '01:44 PM',
    title: 'Singleton SELECT Fails With SQLCODE -811',
    severity: 'SEV-2',
    brief: 'After a business rule allowed customers to hold two active checking accounts, account balance lookup started failing with -811.',
    artifactLabel: 'COBOL-DB2 · BALINQ',
    lang: 'sql',
    code: `EXEC SQL
  SELECT BAL
    INTO :WS-BAL
    FROM PROD.ACCOUNT
   WHERE CUST_ID = :WS-CUST-ID
     AND STATUS  = 'A'
END-EXEC.`,
    suspectLine: 2,
    suspectPrompt: 'Tap the singleton SELECT failing when 2+ active accounts match.',
    suspectHint: 'SELECT INTO can only hold ONE row at a time.',
    suspectExplain: 'Singleton SELECT INTO expects 0 or 1 rows. When 2 active accounts share CUST_ID, Db2 returns SQLCODE -811 (multiple rows returned).',
    fixPrompt: 'Choose the right design fix:',
    options: [
      {
        label: 'Switch to a cursor (DECLARE/OPEN/FETCH/CLOSE) or filter by unique ACCT_ID',
        detail: 'Return all active accounts cleanly instead of picking a random row',
        isCorrect: true,
        feedback: 'Correct! Never mask a multi-account business case blindly with FETCH FIRST 1 ROW unless business rules explicitly want the latest ordered row.',
      },
      {
        label: 'Ignore SQLCODE -811 and display WS-BAL',
        detail: 'Keep running after error',
        isCorrect: false,
        feedback: 'Leaves uninitialized/ambiguous balance data in WS-BAL—major financial accuracy bug!',
      },
      {
        label: 'Run REBIND PACKAGE',
        detail: 'Refresh access path',
        isCorrect: false,
        feedback: 'Data cardinality changed, not the access path timestamp—REBIND will not remove duplicate rows.',
      },
    ],
    fixSnippetLabel: 'MULTI-ROW CURSOR FIX',
    fixSnippet: `EXEC SQL DECLARE C_ACCT CURSOR FOR
  SELECT ACCT_ID, BAL FROM PROD.ACCOUNT
   WHERE CUST_ID = :WS-CUST-ID AND STATUS = 'A'
   ORDER BY ACCT_ID
END-EXEC.`,
    postMortem: 'Reserve singleton SELECT INTO strictly for UNIQUE/PRIMARY KEY predicates; otherwise use an ordered cursor.',
  },
  {
    id: 'lab-db2-5',
    moduleId: 'db2',
    level: 'mid',
    timeStamp: '03:18 AM',
    title: 'Nightly Query Hits S322 After Table Growth',
    severity: 'SEV-1',
    brief: 'A billing query jumped from 4 seconds to 45 minutes (CPU timeout S322 / Db2 -905). You pull EXPLAIN PLAN_TABLE output.',
    artifactLabel: 'SQL · BILLQRY + PLAN_TABLE',
    lang: 'sql',
    code: `-- PLAN_TABLE: ACCESSTYPE='R'  MATCHCOLS=0  INDEXONLY='N'
SELECT ACCT_ID, SUM(AMT)
  FROM PROD.TRANSACTIONS   -- 85M rows, indexed on TXN_DT
 WHERE YEAR(TXN_DT) = 2026
   AND MONTH(TXN_DT) = 12
 GROUP BY ACCT_ID;`,
    suspectLine: 4,
    suspectPrompt: 'Tap the non-SARGable predicate forcing a full 85M-row tablespace scan.',
    suspectHint: 'Wrapping an indexed column inside YEAR()/MONTH() prevents index range scans.',
    suspectExplain: 'ACCESSTYPE="R" and MATCHCOLS=0 confirm Db2 skipped the TXN_DT index because YEAR(TXN_DT) forced Stage 2 evaluation on all 85M rows!',
    fixPrompt: 'Rewrite the predicate to restore index range access:',
    options: [
      {
        label: "Replace YEAR/MONTH with TXN_DT BETWEEN '2026-12-01' AND '2026-12-31'",
        detail: 'Restores Stage 1 index range scan (ACCESSTYPE="I", MATCHCOLS>=1)',
        isCorrect: true,
        feedback: 'Massive CPU win! Writing bare-column range predicates unlocks index matching immediately.',
      },
      {
        label: 'Raise JOB TIME=NOLIMIT',
        detail: 'Let the 45-minute scan finish',
        isCorrect: false,
        feedback: 'Burns huge MIPS/MSU cost and stalls downstream SLAs without fixing the access path.',
      },
      {
        label: 'Add WITH UR',
        detail: 'Skip locks on the full scan',
        isCorrect: false,
        feedback: 'Removes locks only—still scans all 85M rows and risks dirty financial sums!',
      },
    ],
    fixSnippetLabel: 'SARGABLE INDEX RANGE SCAN',
    fixSnippet: `SELECT ACCT_ID, SUM(AMT)
  FROM PROD.TRANSACTIONS
 WHERE TXN_DT BETWEEN '2026-12-01' AND '2026-12-31'
 GROUP BY ACCT_ID;  -- Re-check EXPLAIN: ACCESSTYPE='I'`,
    postMortem: 'Whenever PLAN_TABLE shows ACCESSTYPE="R" on a large table, hunt for functions, type mismatches, or missing RUNSTATS first.',
  },
  {
    id: 'lab-db2-6',
    moduleId: 'db2',
    level: 'senior',
    timeStamp: '02:09 AM',
    title: 'Tablespace Stuck Unavailable (-904) After Load',
    severity: 'SEV-1',
    brief: 'A DBA ran bulk LOAD LOG NO at 01:30 AM. Now every online inquiry against PROD.CUST fails immediately with SQLCODE -904!',
    artifactLabel: 'DB2 · -DIS DB(CUSTDB) SPACE(CUSTTS) RESTRICT',
    lang: 'sql',
    code: `DSNT361I -DB2P DISPLAY DATABASE SUMMARY
NAME     TYPE PART  STATUS
CUSTTS   TS   0001  COPY       -- COPY-PENDING!
-- App error: SQLCODE -904 | REASON 00C90097
-- Updates blocked until full image copy is taken`,
    suspectLine: 3,
    suspectPrompt: 'Tap the restricted status line keeping CUSTTS unavailable.',
    suspectHint: 'Which pending flag does LOAD LOG NO trigger in Db2?',
    suspectExplain: 'LOAD LOG NO bypasses Db2 log writes, so Db2 puts the tablespace in COPY-pending status until a full image copy establishes recoverability.',
    fixPrompt: 'Choose the safe production recovery action:',
    options: [
      {
        label: 'Run full Db2 Image COPY utility on CUSTDB.CUSTTS to clear COPY-pending cleanly',
        detail: 'Restores point-in-time recoverability before reopening writes',
        isCorrect: true,
        feedback: 'Exact DBA practice! Taking an image COPY clears COPY-pending safely without losing recoverability.',
      },
      {
        label: 'Run DELETE FROM PROD.CUST to shrink rows',
        detail: 'Try freeing table space',
        isCorrect: false,
        feedback: 'Fails with -904 while restricted and risks destroying loaded production data.',
      },
      {
        label: 'Recompile the COBOL application',
        detail: 'Rebuild load modules',
        isCorrect: false,
        feedback: '-904 is a Db2 resource availability state, not an application compile issue.',
      },
    ],
    fixSnippetLabel: 'CLEAR COPY-PENDING SAFELY',
    fixSnippet: `COPY TABLESPACE CUSTDB.CUSTTS FULL YES
  COPYDDN(SYSCOPY1) SHRLEVEL CHANGE`,
    postMortem: 'Whenever a utility runs LOAD LOG NO or REORG LOG NO, chain a full image COPY step right after (or use inline COPY).',
  },
  {
    id: 'lab-db2-7',
    moduleId: 'db2',
    level: 'senior',
    timeStamp: '04:55 AM',
    title: 'Two Batch Jobs Deadlock (-911 / 00C90088)',
    severity: 'SEV-1',
    brief: 'Job A updates ACCOUNT then LEDGER. Job B updates LEDGER then ACCOUNT. Both collide every Friday night with -911 reason 00C90088!',
    artifactLabel: 'SQLCA · DEADLOCK VICTIM LOG',
    lang: 'sql',
    code: `-- Job A UOW: UPDATE PROD.ACCOUNT (holds X) -> waits PROD.LEDGER
-- Job B UOW: UPDATE PROD.LEDGER  (holds X) -> waits PROD.ACCOUNT
-- DSNT501I: DEADLOCK REASON=00C90088
-- SQLCODE=-911  (Db2 auto-rolled back victim UOW!)`,
    suspectLine: 2,
    suspectPrompt: 'Tap the opposite lock-order step completing the deadlock cycle.',
    suspectHint: 'A->B colliding with B->A forms a circular wait.',
    suspectExplain: 'Opposite table lock ordering (ACCOUNT→LEDGER vs LEDGER→ACCOUNT) creates a classic circular wait; Db2 kills one victim with -911 / 00C90088.',
    fixPrompt: 'Select the permanent architectural fix:',
    options: [
      {
        label: 'Standardize update order (always ACCOUNT then LEDGER) + retry policy on -911',
        detail: 'Breaks the circular wait mathematically across every concurrent job',
        isCorrect: true,
        feedback: 'Gold-standard concurrency fix! Canonical lock ordering eliminates cyclic deadlocks permanently.',
      },
      {
        label: 'Remove all COMMIT statements from both jobs',
        detail: 'Hold locks for the entire run',
        isCorrect: false,
        feedback: 'Increases lock duration dramatically and triggers lock escalation plus even worse deadlocks.',
      },
      {
        label: 'Change isolation to RR on both packages',
        detail: 'Maximize lock retention',
        isCorrect: false,
        feedback: 'Worsens lock conflicts—RR locks every qualified/scanned row until commit.',
      },
    ],
    fixSnippetLabel: 'CANONICAL UPDATE ORDER',
    fixSnippet: `-- Standard across Job A AND Job B:
-- 1. UPDATE PROD.ACCOUNT WHERE ACCT_ID = :id
-- 2. UPDATE PROD.LEDGER  WHERE ACCT_ID = :id
-- 3. COMMIT every N rows; retry full UOW on -911`,
    postMortem: 'Reason 00C90088 = deadlock (cyclic wait) vs 00C9008E = timeout (IRLM wait limit). Standardize update order across all apps touching shared tables.',
  },

  // ==================== CICS (4) ====================
  {
    id: 'lab-cics-1',
    moduleId: 'cics',
    level: 'starter',
    timeStamp: '10:05 AM',
    title: 'CICS Screen Abends With AEI9 (MAPFAIL)',
    severity: 'SEV-2',
    brief: 'Tellers report their customer inquiry terminal crashes with AEI9 whenever they press Enter without changing any field.',
    artifactLabel: 'CICS-COBOL · CUSTM1',
    lang: 'cobol',
    code: `EVALUATE TRUE
  WHEN EIBCALEN = 0
       PERFORM 1000-SEND-EMPTY-MAP
  WHEN EIBAID = DFHENTER
       EXEC CICS RECEIVE MAP('CUSTM1') MAPSET('CUSTMS')
            INTO(CUSTM1I) END-EXEC
END-EVALUATE.`,
    suspectLine: 5,
    suspectPrompt: 'Tap the command crashing when zero MDTs arrive on Enter.',
    suspectHint: 'Where is RESP() missing on the BMS receive statement?',
    suspectExplain: 'When zero fields have MDT ON (untouched Enter or Clear), RECEIVE MAP raises MAPFAIL (EIBRESP=36). Without RESP(), DFHEIP abends the task with AEI9.',
    fixPrompt: 'Choose the clean production fix:',
    options: [
      {
        label: 'Add RESP(WS-RESP) and handle DFHRESP(MAPFAIL) gracefully',
        detail: 'Check EIBAID for CLEAR/PF3 first, then re-send message on MAPFAIL',
        isCorrect: true,
        feedback: 'Exact! Structured RESP() stops AEI9 and gives tellers a helpful prompt instead of crashing.',
      },
      {
        label: 'Replace RECEIVE MAP with EXEC CICS RETURN',
        detail: 'Skip reading screen input entirely',
        isCorrect: false,
        feedback: 'Breaks the entire screen—no user input would ever be processed.',
      },
      {
        label: 'Change EIBCALEN = 0 to EIBCALEN = 1',
        detail: 'Force initial map send',
        isCorrect: false,
        feedback: 'Never hardcode EIBCALEN; it is 0 only on initial transaction launch.',
      },
    ],
    fixSnippetLabel: 'MAPFAIL-SAFE RECEIVE MAP',
    fixSnippet: `EXEC CICS RECEIVE MAP('CUSTM1') MAPSET('CUSTMS')
     INTO(CUSTM1I) RESP(WS-RESP) END-EXEC.
IF WS-RESP = DFHRESP(MAPFAIL)
   MOVE 'ENTER AN ACCOUNT ID' TO MSGO
END-IF.`,
    postMortem: 'Always handle DFHRESP(MAPFAIL) on RECEIVE MAP and inspect EIBAID (DFHCLEAR, DFHPF3) before receiving.',
  },
  {
    id: 'lab-cics-2',
    moduleId: 'cics',
    level: 'mid',
    timeStamp: '02:18 PM',
    title: 'ASRA (S0C7) Inside Live Inquiry Transaction',
    severity: 'SEV-1',
    brief: 'An online fee calculator crashes with ASRA on one specific account. You trap it in Xpediter/CICS (XPED) with matching DDIO.',
    artifactLabel: 'XPED · CICS SOURCE TRAP',
    lang: 'cobol',
    code: `00412  MOVE ACCT-RAW-FEE TO WS-FEE-PK
00413  COMPUTE WS-TOTAL = WS-BAL + WS-FEE-PK
* XPED PEEK ACCT-RAW-FEE HEX => 40404040`,
    suspectLine: 2,
    suspectPrompt: 'Tap the COBOL verb throwing ASRA (S0C7) on EBCDIC spaces.',
    suspectHint: 'Which statement executes packed-decimal arithmetic on X"40404040"?',
    suspectExplain: 'ACCT-RAW-FEE holds EBCDIC spaces (X"40404040"). Line 00413 performs packed arithmetic on invalid numeric bytes—instant ASRA / S0C7!',
    fixPrompt: 'How do you fix it cleanly after verifying in Xpediter?',
    options: [
      {
        label: 'Guard with IF NUMERIC before moving/computing, and initialize source records',
        detail: 'Route blank fee records safely to 0 or an error message',
        isCorrect: true,
        feedback: 'Clean fix! Using XPED PEEK HEX confirms X"40" spaces in seconds, and IF NUMERIC prevents ASRA permanently.',
      },
      {
        label: 'Run CEMT SET PROG(FEECALC) PHASEIN alone',
        detail: 'Reload the exact same binary',
        isCorrect: false,
        feedback: 'Reloading unchanged code still abends ASRA on the same bad bytes.',
      },
      {
        label: 'Switch from XPED to CEDF to suppress ASRA',
        detail: 'Use CEDF instead of Xpediter',
        isCorrect: false,
        feedback: 'CEDF neither suppresses ASRA nor inspects COBOL arithmetic lines.',
      },
    ],
    fixSnippetLabel: 'NUMERIC GUARD BEFORE ARITHMETIC',
    fixSnippet: `IF ACCT-RAW-FEE-N NUMERIC
   MOVE ACCT-RAW-FEE-N TO WS-FEE-PK
ELSE
   MOVE ZERO TO WS-FEE-PK
END-IF.
COMPUTE WS-TOTAL = WS-BAL + WS-FEE-PK.`,
    postMortem: 'Use Xpediter/CICS (XPED + synced DDIO) to catch ASRA before abending and confirm raw hex bytes via PEEK.',
  },
  {
    id: 'lab-cics-3',
    moduleId: 'cics',
    level: 'mid',
    timeStamp: '11:45 AM',
    title: 'COMMAREA Exceeds 32 KB Limit (AEIV)',
    severity: 'SEV-2',
    brief: 'A new multi-order summary screen expanded its LINK payload to 48,000 bytes and immediately abended with AEIV (LENGERR).',
    artifactLabel: 'CICS-COBOL · ORDLIST',
    lang: 'cobol',
    code: `01 WS-ORDER-BUF  PIC X(48000).
01 WS-ORD-LEN    PIC S9(9) COMP-5 VALUE 48000.
EXEC CICS LINK PROGRAM('ORDSUMM')
     COMMAREA(WS-ORDER-BUF)
     LENGTH(WS-ORD-LEN)
     RESP(WS-RESP)
END-EXEC.`,
    suspectLine: 4,
    suspectPrompt: 'Tap the LINK option violating the 32,763-byte CICS ceiling.',
    suspectHint: 'Which legacy parameter cannot carry 48,000 bytes?',
    suspectExplain: 'COMMAREA has a hard IBM limit of 32,763 bytes (32,767 minus 4 reserved bytes). Passing 48,000 bytes triggers LENGERR (EIBRESP=22, RESP2=11, abend AEIV).',
    fixPrompt: 'Choose the modern IBM-recommended architecture:',
    options: [
      {
        label: 'Migrate payload to a Channel & named BIT Container',
        detail: 'No 32 KB limit, clean decoupling, and preserves COMP-3 fields',
        isCorrect: true,
        feedback: 'Modern CICS standard! Channels & Containers eliminate the 32,763-byte cap cleanly.',
      },
      {
        label: 'Change LENGTH(WS-ORD-LEN) to LENGTH(32763)',
        detail: 'Truncate the trailing 15 KB of orders',
        isCorrect: false,
        feedback: 'Silently drops customer orders and corrupts summary totals!',
      },
      {
        label: 'Compile with TRUNC(OPT)',
        detail: 'Adjust COBOL binary truncation',
        isCorrect: false,
        feedback: 'Compiler option TRUNC has zero effect on the CICS COMMAREA 32 KB limit.',
      },
    ],
    fixSnippetLabel: 'CHANNEL & CONTAINER HANDOFF',
    fixSnippet: `EXEC CICS PUT CONTAINER('ORD-REQ') CHANNEL('ORD-CH')
     FROM(WS-ORDER-BUF) FLENGTH(48000) BIT RESP(WS-RESP)
END-EXEC.
EXEC CICS LINK PROGRAM('ORDSUMM')
     CHANNEL('ORD-CH') RESP(WS-RESP)
END-EXEC.`,
    postMortem: 'Use Channels & Containers for all new CICS interfaces—especially payloads >32 KB or UTF-8/EBCDIC text.',
  },
  {
    id: 'lab-cics-4',
    moduleId: 'cics',
    level: 'senior',
    timeStamp: '03:12 AM',
    title: 'Illegal EXEC SQL COMMIT Breaks CICS-Db2 2PC',
    severity: 'SEV-1',
    brief: 'A ported batch-to-CICS COBOL-Db2 module updates both a recoverable VSAM audit file and Db2, then executes EXEC SQL COMMIT directly.',
    artifactLabel: 'CICS-DB2 · LEDGERUP',
    lang: 'cobol',
    code: `EXEC CICS WRITE FILE('AUDFILE') FROM(WS-AUD)
     RIDFLD(WS-KEY) RESP(WS-RESP) END-EXEC.
EXEC SQL UPDATE PROD.LEDGER SET BAL = :WS-BAL END-EXEC.
EXEC SQL COMMIT END-EXEC.`,
    suspectLine: 4,
    suspectPrompt: 'Tap the line violating CICS Two-Phase Commit ownership.',
    suspectHint: 'Which runtime coordinates commits across VSAM and Db2 in CICS?',
    suspectExplain: 'CICS is the syncpoint coordinator inside online tasks. Calling EXEC SQL COMMIT directly inside CICS fails/breaks atomic coordination across VSAM and Db2.',
    fixPrompt: 'Select the safe CICS commit call:',
    options: [
      {
        label: 'Replace EXEC SQL COMMIT with EXEC CICS SYNCPOINT',
        detail: 'Commits or rolls back VSAM + Db2 atomically together',
        isCorrect: true,
        feedback: 'Spot on! EXEC CICS SYNCPOINT coordinates all recoverable resources in one Two-Phase Commit.',
      },
      {
        label: 'Replace EXEC SQL COMMIT with STOP RUN',
        detail: 'Terminate the run unit immediately',
        isCorrect: false,
        feedback: 'STOP RUN is forbidden in CICS and leaves updates improperly terminated.',
      },
      {
        label: 'Omit the VSAM RESP() check',
        detail: 'Ignore file write failures',
        isCorrect: false,
        feedback: 'Masks audit loss and still breaks CICS commit governance.',
      },
    ],
    fixSnippetLabel: 'ATOMIC CICS SYNCPOINT',
    fixSnippet: `IF WS-RESP = DFHRESP(NORMAL) AND SQLCODE = 0
   EXEC CICS SYNCPOINT RESP(WS-RESP) END-EXEC
ELSE
   EXEC CICS SYNCPOINT ROLLBACK RESP(WS-RESP) END-EXEC
END-IF.`,
    postMortem: 'Inside CICS, let CICS own every unit of work via EXEC CICS SYNCPOINT / SYNCPOINT ROLLBACK.',
  },

  // ==================== SCHEDULERS (2: CA 7 + Control-M) ====================
  {
    id: 'lab-sched-1',
    moduleId: 'schedulers',
    level: 'starter',
    timeStamp: '05:40 AM',
    title: 'CA 7 Job Stuck Past Due-Out Time',
    severity: 'SEV-2',
    brief: 'PAYDLY05 missed its 05:30 start window. You inspect CA 7 Request Queue via LQ.',
    artifactLabel: 'CA 7 · LQ,JOB=PAYDLY05,LIST=RQMT',
    lang: 'cmd',
    code: `JOB=PAYDLY05  QUEUE=REQ  SCHID=001  DOTM=0630
  * JCL=PROD.JCLLIB(PAYDLY05)  HOLD=NO
  * PRED: PAYDLY04   SATISFIED=YES
  * USR:  OK2PAY     SATISFIED=NO   (MANUAL GATE)
  * VRM:  DB2_PAY    MODE=EXCL      SATISFIED=YES`,
    suspectLine: 4,
    suspectPrompt: 'Tap the exact unmet requirement blocking PAYDLY05.',
    suspectHint: 'Which requirement line reports SATISFIED=NO?',
    suspectExplain: 'PAYDLY05 is waiting on a manual user requirement (USR: OK2PAY) in the Request Queue—it cannot move to Ready Queue until posted.',
    fixPrompt: 'After confirming payroll totals are approved, which CA 7 command unblocks it?',
    options: [
      {
        label: 'POST,JOB=PAYDLY05,USR=OK2PAY',
        detail: 'Satisfies the manual requirement so CA 7 promotes it to Ready Queue',
        isCorrect: true,
        feedback: 'Clean ops resolution! POST satisfies the requirement while preserving audit history.',
      },
      {
        label: 'DEMAND,JOB=PAYDLY05 (ignore queue)',
        detail: 'Force a second duplicate copy into the schedule',
        isCorrect: false,
        feedback: 'Creates a duplicate run instead of clearing the blocked scheduled instance.',
      },
      {
        label: 'CANCEL,JOB=PAYDLY05',
        detail: 'Remove payroll job from CA 7',
        isCorrect: false,
        feedback: 'Skips payroll completely and breaks downstream triggers.',
      },
    ],
    fixSnippetLabel: 'CA 7 REQUIREMENT POST',
    fixSnippet: `POST,JOB=PAYDLY05,USR=OK2PAY
LQ,JOB=PAYDLY05              * Confirm move REQ -> RDY -> ACT`,
    postMortem: 'Run LQ,JOB=x,LIST=RQMT first to separate unmet requirements from holds or initiator scarcity.',
  },
  {
    id: 'lab-sched-2',
    moduleId: 'schedulers',
    level: 'senior',
    timeStamp: '06:00 AM',
    title: 'Control-M Job Fired 2 Hours Early!',
    severity: 'SEV-1',
    brief: 'GLPOST executed on an empty input GDG at 06:00 AM—even though its predecessor GLEXTR does not finish until 08:00 AM!',
    artifactLabel: 'CONTROL-M · PREDECESSOR ACTIONS / ON-DO (LEGACY SYNTAX)',
    lang: 'cmd',
    code: `JOB=GLEXTR   FOLDER=FIN_DAILY
  IN COND:  EXT_FILE_READY   ODAT
  ON OSCOMPSTAT EQ 0
    DO COND ADD GLEXTR_OK    STAT
    DO OK`,
    suspectLine: 4,
    suspectPrompt: 'Tap the ON/DO bug causing phantom next-day early triggers.',
    suspectHint: 'Notice the date scope on DO COND ADD GLEXTR_OK.',
    suspectExplain: 'Using STAT (static) persists GLEXTR_OK across New Day rollover—so today’s GLPOST saw yesterday’s leftover condition and ran immediately.',
    fixPrompt: 'How do you fix this permanently?',
    options: [
      {
        label: 'Scope condition to ODAT & clean up stale STAT condition',
        detail: 'Isolates each business day cleanly so successors wait for today’s run',
        isCorrect: true,
        feedback: 'Nailed it! ODAT conditions reset naturally with every New Day business date.',
      },
      {
        label: 'Set GLPOST to FORCE OK every morning',
        detail: 'Hide red NOTOK alerts',
        isCorrect: false,
        feedback: 'Masks empty-file corruption and breaks financial reporting integrity.',
      },
      {
        label: 'Delete the SMART Folder calendar',
        detail: 'Disable scheduling dates',
        isCorrect: false,
        feedback: 'Breaks holiday/business-day rules without solving condition scope.',
      },
    ],
    fixSnippetLabel: 'ODATE-SCOPED CONDITION',
    fixSnippet: `  ON OSCOMPSTAT EQ 0
    DO COND ADD GLEXTR_OK    ODAT
    DO OK`,
    postMortem: 'Audit Control-M flows for accidental STAT conditions; reserve STAT only for intentional persistent flags with explicit DEL cleanup.',
  },

  // ==================== SCM (2: Endevor + ChangeMan ZMF) ====================
  {
    id: 'lab-scm-1',
    moduleId: 'scm',
    level: 'starter',
    timeStamp: '02:35 PM',
    title: 'Endevor CAST Blocked by SMGR116E',
    severity: 'SEV-2',
    brief: 'You finished a bug fix in DEV Stage 1, but CAST fails with out-of-sync error SMGR116E on element PAYCALC.',
    artifactLabel: 'ENDEVOR · CAST REPORT',
    lang: 'cmd',
    code: `PACKAGE: PKG00842   ELEMENT: PAYCALC (TYPE=COBOL)
  DEV  STG1 BASE LEVEL: 01.04  (your edit)
  PROD STG2 CURR LEVEL: 01.05  (hotfix promoted Tuesday!)
  SMGR116E: SYNCHRONIZATION ERROR DETECTED (VVLL 0105)`,
    suspectLine: 4,
    suspectPrompt: 'Tap the message explaining why Endevor stopped the package.',
    suspectHint: 'Compare your DEV base level with the live PROD level.',
    suspectExplain: 'An emergency hotfix bumped PROD to 01.05 after you pulled 01.04. Promoting blindly would silently overwrite Tuesday’s prod fix.',
    fixPrompt: 'Choose the safe developer workflow:',
    options: [
      {
        label: 'Retrieve PROD 01.05, merge your changes, GENERATE & re-CAST',
        detail: 'Preserves Tuesday’s hotfix alongside your new fix cleanly',
        isCorrect: true,
        feedback: 'Textbook SCM hygiene! Never stomp an upstream level.',
      },
      {
        label: 'Pass BYPASS SYNC and force-move 01.04 to PROD',
        detail: 'Push straight over Tuesday’s fix',
        isCorrect: false,
        feedback: 'Regression outage! Reintroduces the bug fixed on Tuesday.',
      },
      {
        label: 'Delete PAYCALC from PROD first',
        detail: 'Remove prod element to clear mismatch',
        isCorrect: false,
        feedback: 'Destroys prod history and causes immediate S806 in batch/online.',
      },
    ],
    fixSnippetLabel: 'CLEAN SYNC & MERGE',
    fixSnippet: `RETRIEVE ELEMENT 'PAYCALC' FROM ENV 'PROD' SYS 'PAY' SUB 'APP' TYPE 'COBOL' STAGE 2
* Merge DEV changes into 01.05 -> UPDATE -> GENERATE
* Re-run CAST -> APPROVE -> EXECUTE`,
    postMortem: 'Treat Endevor sync errors (SMGR116E/C) as a merge guard preventing silent regression outages. (C1G0265I is just informational.)',
  },
  {
    id: 'lab-scm-2',
    moduleId: 'scm',
    level: 'senior',
    timeStamp: '02:30 AM',
    title: 'ChangeMan Copybook Domino (S0C4)',
    severity: 'SEV-1',
    brief: 'A ChangeMan release lengthened a shared copybook (CUSTCPY). Now 3 untouched COBOL programs crash with S0C4/S0C7 in production!',
    artifactLabel: 'CHANGEMAN · AUDIT PREVIEW',
    lang: 'cmd',
    code: `PKG #004512  STATUS: DEV -> AUDIT
  COMP: CUSTCPY  (TYPE=CPY)  NEW LENGTH=240 (was 200)
  COMP: CUSTUPD  (TYPE=COB)  RECOMPILED=YES
  SYNCH04!: CUSTBILL / CUSTRPT / CUSTAPI COPYBOOK MISMATCH (CUSTCPY)!`,
    suspectLine: 4,
    suspectPrompt: 'Tap the audit warning skipped prior to emergency install.',
    suspectHint: 'Which untouched programs still hold old 200-byte compiled offsets?',
    suspectExplain: 'Only CUSTUPD was recompiled with the 240-byte copybook. The other 3 load modules still assume the old 200-byte layout—instant offset corruption!',
    fixPrompt: 'How do you remediate and prevent this permanently?',
    options: [
      {
        label: 'Run BACKOUT (or stage hotfix), add all 3 COB recompiles + DB2 binds, re-AUDIT before FREEZE',
        detail: 'Restores safety now and aligns every dependent load/DBRM atomically',
        isCorrect: true,
        feedback: 'Flawless release engineering! Impact Analysis + Audit-before-Freeze catches every domino effect.',
      },
      {
        label: 'Run REVERT on the already-installed package',
        detail: 'Revert handles uninstalled frozen packages only',
        isCorrect: false,
        feedback: 'REVERT is for frozen UNINSTALLED packages—installed prod releases require BACKOUT.',
      },
      {
        label: 'Disable ChangeMan Audit for emergency packages',
        detail: 'Speed up future installs',
        isCorrect: false,
        feedback: 'Guarantees repeat production outages and fails compliance audits.',
      },
    ],
    fixSnippetLabel: 'FULL IMPACT PACKAGE',
    fixSnippet: `PKG #004512:
  CPY: CUSTCPY
  COB: CUSTUPD, CUSTBILL, CUSTRPT, CUSTAPI  (RECOMPILE=YES)
  DBR: matching DB2 Option binds -> AUDIT (RC=0) -> FREEZE -> INSTALL`,
    postMortem: 'Whenever a shared copybook changes, bundle every Impact Analysis hit (COB + DBR) together and require clean AUDIT before FREEZE.',
  },
  // SQL Query Labs (4 verified cases)
  {
    id: 'lab-sql-1',
    moduleId: 'sql',
    level: 'mid',
    timeStamp: '09:15 AM',
    title: 'NOT IN Returning Zero Rows',
    severity: 'SEV-1',
    brief: 'A daily compliance report suddenly returned 0 rows with SQLCODE 0 after one NULL CUST_ID entered PROD.BLACKLIST.',
    artifactLabel: 'SQL · COMPLIANCE QUERY',
    lang: 'sql',
    code: `SELECT c.CUST_ID, c.CUST_NAME
  FROM PROD.CUSTOMER c
 WHERE c.CUST_ID NOT IN (
         SELECT b.CUST_ID FROM PROD.BLACKLIST b
       );`,
    suspectLine: 3,
    suspectPrompt: 'Tap the line causing every row to be silently filtered out.',
    suspectHint: 'Which operator collapses to UNKNOWN when even one NULL enters the list?',
    suspectExplain: 'NOT IN expands to <> val1 AND <> NULL, which evaluates to UNKNOWN—excluding every customer silently with no SQL error.',
    fixPrompt: 'Choose the safest production fix.',
    options: [
      {
        label: 'Replace NOT IN with NOT EXISTS (SELECT 1 FROM PROD.BLACKLIST b WHERE b.CUST_ID = c.CUST_ID)',
        detail: 'Completely immune to NULLs and short-circuits on first match',
        isCorrect: true,
        feedback: 'Spot on! NOT EXISTS is the ANSI/Db2 gold standard for safe anti-joins.',
      },
      {
        label: 'Add DISTINCT inside the subquery',
        detail: 'Deduplicate blacklist values before comparing',
        isCorrect: false,
        feedback: 'DISTINCT still keeps one NULL row, so NOT IN still returns 0 rows.',
      },
      {
        label: 'Wrap the outer SELECT in COALESCE',
        detail: 'Replace NULL outputs with empty string',
        isCorrect: false,
        feedback: 'Zero rows are returned before SELECT even executes.',
      },
    ],
    fixSnippetLabel: 'SAFE ANTI-JOIN',
    fixSnippet: `SELECT c.CUST_ID, c.CUST_NAME
  FROM PROD.CUSTOMER c
 WHERE NOT EXISTS (
   SELECT 1 FROM PROD.BLACKLIST b
    WHERE b.CUST_ID = c.CUST_ID
 );`,
    postMortem: 'Never trust NOT IN against a nullable subquery column. Prefer NOT EXISTS (or add WHERE b.CUST_ID IS NOT NULL).',
  },
  {
    id: 'lab-sql-2',
    moduleId: 'sql',
    level: 'starter',
    timeStamp: '11:08 AM',
    title: 'LEFT JOIN Dropped Unpaid Customers',
    severity: 'SEV-2',
    brief: 'Finance needs every customer listed even if they have no PAID invoice yet, but unmatched customers vanished from the output.',
    artifactLabel: 'SQL · BILLING EXTRACT',
    lang: 'sql',
    code: `SELECT c.CUST_ID, c.CUST_NAME, p.PAY_ID, p.AMT
  FROM PROD.CUSTOMER c
  LEFT JOIN PROD.PAYMENT p
    ON p.CUST_ID = c.CUST_ID
 WHERE p.STATUS = 'PAID';`,
    suspectLine: 5,
    suspectPrompt: 'Tap the clause silently converting LEFT JOIN into INNER JOIN.',
    suspectHint: 'Which filter discards rows where p.* columns were NULL-padded?',
    suspectExplain: 'Unmatched customers have p.STATUS = NULL. Filtering p.STATUS = \'PAID\' in WHERE rejects those rows right after the join.',
    fixPrompt: 'How do you preserve unmatched customers?',
    options: [
      {
        label: 'Move AND p.STATUS = \'PAID\' into the LEFT JOIN ON clause',
        detail: 'Filters payments before NULL-padding unmatched customers',
        isCorrect: true,
        feedback: 'Exact fix! Predicates on the outer (right) table belong inside ON.',
      },
      {
        label: 'Change LEFT JOIN to RIGHT JOIN',
        detail: 'Swap table preservation order',
        isCorrect: false,
        feedback: 'RIGHT JOIN keeps payments, losing even more unpaid customers.',
      },
      {
        label: 'Add GROUP BY c.CUST_ID at the bottom',
        detail: 'Group results by customer key',
        isCorrect: false,
        feedback: 'WHERE runs before GROUP BY, so unmatched customers are already gone.',
      },
    ],
    fixSnippetLabel: 'TRUE LEFT OUTER JOIN',
    fixSnippet: `SELECT c.CUST_ID, c.CUST_NAME, p.PAY_ID, p.AMT
  FROM PROD.CUSTOMER c
  LEFT JOIN PROD.PAYMENT p
    ON p.CUST_ID = c.CUST_ID
   AND p.STATUS  = 'PAID';`,
    postMortem: 'After an outer join, putting a non-NULL filter on the nullable table in WHERE silently turns it back into an INNER JOIN.',
  },
  {
    id: 'lab-sql-3',
    moduleId: 'sql',
    level: 'mid',
    timeStamp: '01:42 PM',
    title: 'Missing Duplicate Ledger Entries',
    severity: 'SEV-1',
    brief: 'A merged current + archive ledger extract is short by $450. Two identical $450 card taps happened on the same day—one vanished!',
    artifactLabel: 'SQL · LEDGER MERGE',
    lang: 'sql',
    code: `SELECT ACCT_ID, TXN_DT, AMT
  FROM PROD.LEDGER_CURR
UNION
SELECT ACCT_ID, TXN_DT, AMT
  FROM PROD.LEDGER_ARCH;`,
    suspectLine: 3,
    suspectPrompt: 'Tap the operator silently deduplicating valid transactions.',
    suspectHint: 'Which set keyword runs an implicit DISTINCT sort across branches?',
    suspectExplain: 'Plain UNION removes identical rows across the combined result set—dropping legitimate duplicate payments AND wasting sort CPU.',
    fixPrompt: 'Which change restores the missing $450 and speeds up the query?',
    options: [
      {
        label: 'Replace UNION with UNION ALL',
        detail: 'Preserves every row without a dedup sort pass',
        isCorrect: true,
        feedback: 'Clean fix! UNION ALL keeps legitimate duplicate ledger rows and avoids an unnecessary sort.',
      },
      {
        label: 'Add ORDER BY ACCT_ID, TXN_DT at the end',
        detail: 'Sort combined rows deterministically',
        isCorrect: false,
        feedback: 'Sorting does not restore rows already removed by UNION.',
      },
      {
        label: 'Switch UNION to INTERSECT',
        detail: 'Compare matching rows between tables',
        isCorrect: false,
        feedback: 'INTERSECT returns only rows appearing in BOTH tables.',
      },
    ],
    fixSnippetLabel: 'FAST LOSSLESS UNION',
    fixSnippet: `SELECT ACCT_ID, TXN_DT, AMT
  FROM PROD.LEDGER_CURR
UNION ALL
SELECT ACCT_ID, TXN_DT, AMT
  FROM PROD.LEDGER_ARCH;`,
    postMortem: 'Default to UNION ALL for financial/event unions unless deduplication is explicitly required by the business rule.',
  },
  {
    id: 'lab-sql-4',
    moduleId: 'sql',
    level: 'senior',
    timeStamp: '04:18 PM',
    title: 'Correlated UPDATE Wiped Unmatched Emails',
    severity: 'SEV-1',
    brief: 'A hotfix patch intended to update 120 customer emails in STAGE.CUST_FIX just set 48,000 other customers\' EMAIL to NULL!',
    artifactLabel: 'SQL · DATA PATCH',
    lang: 'sql',
    code: `UPDATE PROD.CUSTOMER c
   SET c.EMAIL = (
     SELECT s.EMAIL
       FROM STAGE.CUST_FIX s
      WHERE s.CUST_ID = c.CUST_ID
   );  -- No outer WHERE predicate!`,
    suspectLine: 6,
    suspectPrompt: 'Tap the missing-guard line that caused all 48,120 rows to be updated.',
    suspectHint: 'Where is the filter restricting UPDATE to only customers present in STAGE.CUST_FIX?',
    suspectExplain: 'Without an outer WHERE EXISTS (...) clause, UPDATE touches every row in PROD.CUSTOMER. Unmatched scalar subqueries return NULL, wiping EMAIL.',
    fixPrompt: 'How do you make correlated updates safe in production?',
    options: [
      {
        label: 'Add WHERE EXISTS (SELECT 1 FROM STAGE.CUST_FIX s WHERE s.CUST_ID = c.CUST_ID) (or use MERGE)',
        detail: 'Updates strictly matched customers and leaves all others intact',
        isCorrect: true,
        feedback: 'Textbook safety! Always preview the matching COUNT(*) with the same WHERE EXISTS (or use MERGE INTO).',
      },
      {
        label: 'Wrap the outer UPDATE with FETCH FIRST 120 ROWS ONLY',
        detail: 'Cap row updates at 120',
        isCorrect: false,
        feedback: 'It would update an arbitrary 120 rows and still overwrite non-matching ones with NULL.',
      },
      {
        label: 'Replace = with IN inside the SET clause',
        detail: 'Use multi-row comparison syntax',
        isCorrect: false,
        feedback: 'SET col IN (...) is invalid SQL syntax.',
      },
    ],
    fixSnippetLabel: 'GUARDED UPDATE',
    fixSnippet: `UPDATE PROD.CUSTOMER c
   SET c.EMAIL = (
     SELECT s.EMAIL FROM STAGE.CUST_FIX s
      WHERE s.CUST_ID = c.CUST_ID
   )
 WHERE EXISTS (
   SELECT 1 FROM STAGE.CUST_FIX s
    WHERE s.CUST_ID = c.CUST_ID
 );`,
    postMortem: 'Before any prod UPDATE/DELETE, run SELECT COUNT(*) with the identical WHERE clause inside a transaction and verify before COMMIT.',
  },

  // ==================== REXX (3) ====================
  {
    id: 'lab-rexx-1',
    moduleId: 'rexx',
    level: 'starter',
    timeStamp: '08:25 AM',
    title: 'SYSPROC EXEC Crashes as CLIST',
    severity: 'SEV-2',
    brief: 'A developer copied a new health-check script into a shared SYSPROC library, and TSO fails immediately on line 2 with CLIST syntax errors.',
    artifactLabel: 'TSO · SYSPROC(CHKJOB)',
    lang: 'rexx',
    code: `/* Nightly job status checker */
SIGNAL ON NOVALUE
PARSE ARG jobName
SAY 'Checking' jobName
EXIT 0`,
    suspectLine: 1,
    suspectPrompt: 'Tap the line missing the mandatory SYSPROC interpreter marker.',
    suspectHint: 'How does TSO tell REXX apart from legacy CLIST inside SYSPROC?',
    suspectExplain: 'Line 1 lacks the word REXX inside its comment. TSO treats the member as a CLIST and aborts on REXX keywords like SIGNAL and PARSE.',
    fixPrompt: 'Choose the clean fix:',
    options: [
      {
        label: 'Place /* REXX */ on line 1 (or move the script to SYSEXEC)',
        detail: 'Tells TSO explicitly to run the REXX interpreter',
        isCorrect: true,
        feedback: 'Spot on! Line 1 /* REXX */ works in both SYSPROC and SYSEXEC cleanly.',
      },
      {
        label: 'Remove SIGNAL ON NOVALUE',
        detail: 'Hide the first keyword error',
        isCorrect: false,
        feedback: 'TSO still parses the script as CLIST and crashes on PARSE ARG / SAY.',
      },
      {
        label: 'Change EXIT 0 to STOP RUN',
        detail: 'Use COBOL exit verb',
        isCorrect: false,
        feedback: 'STOP RUN is invalid in both REXX and CLIST.',
      },
    ],
    fixSnippetLabel: 'VALID REXX HEADER',
    fixSnippet: `/* REXX - Nightly job status checker */
SIGNAL ON NOVALUE
PARSE ARG jobName
SAY 'Checking' jobName
EXIT 0`,
    postMortem: 'Always start every REXX script with /* REXX */ on line 1 regardless of library.',
  },
  {
    id: 'lab-rexx-2',
    moduleId: 'rexx',
    level: 'mid',
    timeStamp: '09:40 AM',
    title: 'Second Run Fails With IKJ56246I (File In Use)',
    severity: 'SEV-2',
    brief: 'A TSO REXX tool runs once cleanly, then crashes on the second invocation saying INDD is already allocated and busy.',
    artifactLabel: 'REXX · READLOG',
    lang: 'rexx',
    code: `/* REXX */
ADDRESS TSO "ALLOC FI(INDD) DA('PROD.APP.LOG') SHR"
ADDRESS MVS "EXECIO * DISKR INDD (STEM rec."
SAY 'Read' rec.0 'rows'
EXIT 0`,
    suspectLine: 3,
    suspectPrompt: 'Tap the EXECIO line leaving the dataset open without closing.',
    suspectHint: 'Which EXECIO keyword flushes buffers and closes INDD?',
    suspectExplain: 'Omitting FINIS leaves INDD open—and omitting FREE FI(INDD) leaves the DDname allocated inside the TSO session, triggering IKJ56246I on subsequent ALLOC. (Cross-job dataset ENQ contention is IKJ56225I.)',
    fixPrompt: 'How do you make the EXEC safely re-runnable?',
    options: [
      {
        label: 'Add FINIS to EXECIO, REUSE on ALLOC, and FREE FI(INDD) before EXIT',
        detail: 'Closes the dataset cleanly and releases the ENQ every run',
        isCorrect: true,
        feedback: 'Clean hygiene! FINIS + FREE FI prevents IKJ56246I and dataset contention.',
      },
      {
        label: 'Switch SHR to OLD on ALLOC',
        detail: 'Ask for exclusive lock',
        isCorrect: false,
        feedback: 'Still fails IKJ56246I and blocks concurrent batch readers unnecessarily.',
      },
      {
        label: 'Replace rec. with rec.0 in STEM',
        detail: 'Drop the trailing dot',
        isCorrect: false,
        feedback: 'Invalid stem syntax; does nothing to close or free INDD.',
      },
    ],
    fixSnippetLabel: 'CLEAN ALLOC / FINIS / FREE',
    fixSnippet: `ADDRESS TSO "ALLOC FI(INDD) DA('PROD.APP.LOG') SHR REUSE"
ADDRESS MVS "EXECIO * DISKR INDD (STEM rec. FINIS"
ADDRESS TSO "FREE FI(INDD)"`,
    postMortem: 'Every ALLOC in REXX should pair with (FINIS on final EXECIO and FREE FI(dd) on every exit path.',
  },
  {
    id: 'lab-rexx-3',
    moduleId: 'rexx',
    level: 'senior',
    timeStamp: '04:10 PM',
    title: 'Subroutine Drops Arg 2 & Hides Stem Data',
    severity: 'SEV-1',
    brief: 'A REXX report script calls ADDROW with two arguments, yet mode arrives empty and log.0 stays 0 in the main loop!',
    artifactLabel: 'REXX · BUILDREP',
    lang: 'rexx',
    code: `/* REXX */
log.0 = 0
CALL ADDROW 'PAYDLY01', 'OK'
SAY 'Entries:' log.0   /* prints 0! */
EXIT 0
ADDROW: PROCEDURE EXPOSE log
  PARSE ARG job mode
  n = log.0 + 1; log.0 = n; log.n = job mode
  RETURN`,
    suspectLine: 6,
    suspectPrompt: 'Tap the PROCEDURE header failing to expose compound stem log.',
    suspectHint: 'What single character turns scalar log into compound stem log.?',
    suspectExplain: 'EXPOSE log shares only a scalar variable named LOG—not log.0 or log.1! On top of that, PARSE ARG job mode lacks a comma for the two CALL arguments.',
    fixPrompt: 'Select the complete fix for both bugs:',
    options: [
      {
        label: 'Use PROCEDURE EXPOSE log. AND PARSE ARG job, mode',
        detail: 'Trailing dot exposes the entire stem; comma splits CALL arg 1 and arg 2',
        isCorrect: true,
        feedback: 'Sharp catch! Both classic REXX interview bugs fixed in two characters.',
      },
      {
        label: 'Remove EXPOSE entirely',
        detail: 'Hide even more variables from the subroutine',
        isCorrect: false,
        feedback: 'Makes log completely local so log.0 remains 0 forever.',
      },
      {
        label: 'Change log.0 to LOG0 everywhere',
        detail: 'Remove dots completely',
        isCorrect: false,
        feedback: 'Breaks REXX compound arrays and still misses the comma in PARSE ARG.',
      },
    ],
    fixSnippetLabel: 'EXPOSED STEM + COMMA PARSE ARG',
    fixSnippet: `ADDROW: PROCEDURE EXPOSE log.
  PARSE ARG job, mode
  n = log.0 + 1; log.0 = n; log.n = job mode
  RETURN`,
    postMortem: 'Always remember the two REXX dots/commas: EXPOSE stem. (dot!) and PARSE ARG a, b (comma for CALL args!).',
  },
];

export const LAB_COUNT_BY_MODULE: Record<ModuleId, number> = INCIDENT_LABS.reduce(
  (acc, lab) => {
    acc[lab.moduleId] = (acc[lab.moduleId] ?? 0) + 1;
    return acc;
  },
  { jcl: 0, cobol: 0, db2: 0, cics: 0, sql: 0, schedulers: 0, scm: 0, rexx: 0 }
);
