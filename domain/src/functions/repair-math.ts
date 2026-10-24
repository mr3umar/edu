// Repairs maths written with each token as its own tag (<١٣></١٣> for
// <mn>١٣</mn>). Inside <math> only, each such pair becomes the token it
// stands for: a number <mn>, a name <mi>, anything else (a sign) <mo>.
// It leaves three cases alone:
// - A lone tag with no closing pair, like <١٣>.
// - A pair with something inside, like <١٣>x</١٣>.
// - Tokens named with Latin letters, like <x></x>. These still aren't valid MathML.

const MATH = /<math\b[^>]*>[\s\S]*?<\/math>/gi;
// <X></X>, X not a real tag name (doesn't start with a Latin letter).
const TOKEN_TAG = /<([^\sA-Za-z/<>!?][^\s<>/]*)>\s*<\/\1>/gu;
const NUMBER = /^[\p{N}.,٫٬]+$/u;
const NAME = /^\p{L}[\p{L}\p{M}]*$/u;

export function repairMathTokens(html: string): string {
  if (!/<math\b/i.test(html)) return html;
  return html.replace(MATH, math => math.replace(TOKEN_TAG, (_, token: string) => {
    const tag = NUMBER.test(token) ? 'mn' : NAME.test(token) ? 'mi' : 'mo';
    return `<${tag}>${token}</${tag}>`;
  }));
}

repairMathTokens('<math dir="rtl"><١٣></١٣><mfrac><١></١><٣></٣></mfrac></math>')
// → '<math dir="rtl"><mn>١٣</mn><mfrac><mn>١</mn><mn>٣</mn></mfrac></math>'

repairMathTokens('<math><س></س><+></+><٢></٢></math>')
// → '<math><mi>س</mi><mo>+</mo><mn>٢</mn></math>'