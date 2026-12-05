// The app's MUI buttons are a fixed 48px; scale them with the page.
export const fpxSx = { height: "calc(48*var(--fpx))", px: "calc(24*var(--fpx))" };
export const disabledCancelSx = {
  "&.Mui-disabled": {
    color: "var(--color-brand-purple)",
    border: "1px solid var(--color-brand-purple)",
    opacity: 0.5,
  },
};
