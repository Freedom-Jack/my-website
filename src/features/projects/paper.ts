/** The drawing kit supplies this exact solid base for standalone viewing.
 * Lift only that sheet. Other colours, shapes and third-party figures stay put. */
export const onPaper = (svg: string) => svg.replace('<rect width="960" height="540" fill="#f4f2ec"/>', '');
