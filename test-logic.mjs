// 사용법:  node test-logic.mjs index.html
// HTML 안의 "// @logic-start" ~ "// @logic-end" 구간만 잘라 Node에서 실행합니다.
// 종료 코드: 0 = 전부 통과 / 1 = 테스트 실패 / 2 = 파일·구간을 못 찾음 / 3 = 로직 코드 자체 오류
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const file = process.argv[2] ?? 'digital_altar.html';

// ---- 1) HTML 파일 확인 ----
if (!existsSync(file)) {
    const here = readdirSync('.').filter(f => !f.startsWith('.git') || f === '.github');
    const htmls = here.filter(f => f.toLowerCase().endsWith('.html'));
    console.error(`❌ [원인] HTML 파일 "${file}"을(를) 찾을 수 없습니다.`);
    console.error(`   현재 폴더(${process.cwd()})에 있는 파일: ${here.join(', ') || '(없음)'}`);
    if (htmls.length) {
        console.error(`   [해결] HTML 파일 이름이 다른 것 같습니다. test.yml 마지막 줄을 이렇게 바꾸세요:`);
        console.error(`          run: node test-logic.mjs ${htmls[0]}`);
    } else {
        console.error(`   [해결] 저장소 루트(맨 위 폴더)에 HTML 파일을 올리세요.`);
    }
    process.exit(2);
}

// ---- 2) 테스트 구간 찾기 (윈도우 줄바꿈 CRLF도 허용) ----
const html = readFileSync(file, 'utf8');
const match = html.match(/\/\/ @logic-start\r?\n([\s\S]*?)\/\/ @logic-end/);
if (!match) {
    console.error(`❌ [원인] "${file}" 안에서 // @logic-start ~ // @logic-end 표시를 찾지 못했습니다.`);
    console.error(`   [해결] 수정 전(옛) HTML을 올린 것 같습니다. 수정된 최신 digital_altar.html로 교체하세요.`);
    process.exit(2);
}

// ---- 3) 로직 실행 ----
let logic;
try {
    logic = new Function(`${match[1]}\nreturn { runSelfTests, getMoonAge };`)();
} catch (err) {
    console.error(`❌ [원인] 테스트 구간의 코드를 실행하다 오류가 났습니다: ${err.message}`);
    console.error(`   [해결] HTML 파일이 중간에 잘렸거나 수정 중 문법 오류가 생겼는지 확인하세요.`);
    process.exit(3);
}

const results = logic.runSelfTests();
for (const r of results) {
    console.log(`${r.pass ? '✅' : '❌'} ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
}

// ---- 참고: 수정 전 코드와 비교 ----
console.log('\n--- 수정 전 코드와 비교 ---');
const N = 60000, oldCounts = {};
for (let i = 0; i < N; i++) {
    const k = [0, 1, 2].sort(() => Math.random() - 0.5).join('');
    oldCounts[k] = (oldCounts[k] || 0) + 1;
}
console.log('옛 셔플 순열 분포 (이상적으로는 전부 약 10000):', oldCounts);

function legacyMoonAge(d) {
    const day = d.getUTCDate(), month = d.getUTCMonth() + 1, year = d.getUTCFullYear();
    const c = Math.floor(year / 100), e = 2 - c + Math.floor(c / 4);
    const jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + e - 1524.5;
    return (jd - 2451549.5) % 29.5305882;
}
for (const iso of ['2024-01-11T12:00Z', '2024-02-09T23:00Z', '2025-03-29T11:00Z']) {
    const d = new Date(iso);
    console.log(`${iso.slice(0, 10)} 실제 신월 → 옛 공식 월령 ${legacyMoonAge(d).toFixed(2)}일 / 새 공식 ${logic.getMoonAge(d).toFixed(2)}일 (0 또는 29.5에 가까워야 정답)`);
}

const failed = results.filter(r => !r.pass).length;
console.log(`\n총 ${results.length}개 중 ${results.length - failed}개 통과`);
if (failed) console.error(`❌ [원인] 위에서 ❌ 표시된 테스트 ${failed}개가 실패했습니다. 기대값과 실제값을 비교해 해당 로직을 확인하세요.`);
process.exit(failed ? 1 : 0);
