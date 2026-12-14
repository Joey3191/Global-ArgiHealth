// Who made the film. Leave BRAND null for no branding; otherwise:
//   logo: the company logo (PNG; a transparent background, or a white card that is drawn with rounded corners)
//   logoHasName: true when the logo already shows the company name (the opening card then shows only the logo)
//   icon: an optional small mark for the corner watermark (else the logo is used)
//   name: the name shown as "出品" (producer); short: a shorter name for the corner watermark
//   tel: an optional second watermark line; line: an optional contact line on the end card and credits
//   contact: the same contact without the word "联络" (used by the language versions of the long film)
const BRAND = {
  logo: 'brand/uwin_logo.png',
  logoHasName: true,
  icon: 'brand/uwin_icon.png',
  name: 'UWIN TRAVEL SDN. BHD.',
  short: 'UWIN TRAVEL',
  tel: '016-6667513',
  line: '联络：JOEY M CHONG　016-6667513',
  contact: 'JOEY M CHONG　016-6667513', // the long film puts its own word for "contact" in front
};
