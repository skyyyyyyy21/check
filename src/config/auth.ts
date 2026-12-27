// 文件说明：本校学号、手机号与验证码规则配置
/**
 * 本校学生身份规则配置
 * 如需改为真实学号规则，只需修改 studentIdPattern 与 studentIdHint。
 * 默认规则：12 位数字，第 5-6 位为本校学院代码（01 / 02 / 03）。
 */
const SCHOOL_COLLEGE_CODES = ['01', '02', '03']

export const authConfig = {
  studentIdPattern: /^\d{4}(01|02|03)\d{6}$/,
  studentIdHint: `12 位本校学号，第 5-6 位为学院代码（${SCHOOL_COLLEGE_CODES.join(' / ')}）`,
  phonePattern: /^1[3-9]\d{9}$/,
  minPasswordLength: 6,
  codeLength: 6,
  codeExpireSeconds: 300
}

export function isSchoolStudentId(value: string): boolean {
  return authConfig.studentIdPattern.test(value.trim())
}

export function isValidPhone(value: string): boolean {
  return authConfig.phonePattern.test(value.trim())
}

export function maskPhone(phone: string): string {
  return phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
}
