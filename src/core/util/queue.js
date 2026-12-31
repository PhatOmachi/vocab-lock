/** Hàng đợi: các việc chạy lần lượt, việc trước lỗi không chặn việc sau */
export function createQueue() {
  let chain = Promise.resolve();
  return (fn) => {
    const p = chain.then(fn, fn);
    chain = p.catch(() => {});
    return p;
  };
}
