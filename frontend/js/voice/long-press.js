const HOLD_MS = 1000;
const MOVE_TOLERANCE_PX = 10;

/** Calls `onHold` when the user holds anywhere on the page for one second. */
export function setupLongPress(onHold) {
    let timer;
    let start;
    let touching = false;
    let swallowClick = false;

    const begin = (x, y) => {
        cancel();
        swallowClick = false;
        start = { x, y };
        timer = setTimeout(() => {
            swallowClick = true;
            onHold();
        }, HOLD_MS);
    };
    const move = (x, y) => {
        if (!start) return;
        if (
            Math.abs(x - start.x) > MOVE_TOLERANCE_PX ||
            Math.abs(y - start.y) > MOVE_TOLERANCE_PX
        ) {
            cancel();
        }
    };
    function cancel() {
        clearTimeout(timer);
        start = undefined;
    }

    const { body } = document;
    body.addEventListener('mousedown', (e) => {
        if (e.button === 0) begin(e.clientX, e.clientY);
    });
    body.addEventListener('mousemove', (e) => move(e.clientX, e.clientY));
    body.addEventListener('mouseup', cancel);
    body.addEventListener('mouseleave', cancel);

    const touchOptions = { passive: true };
    body.addEventListener(
        'touchstart',
        (e) => {
            touching = true;
            begin(e.touches[0].clientX, e.touches[0].clientY);
        },
        touchOptions,
    );
    body.addEventListener(
        'touchmove',
        (e) => move(e.touches[0].clientX, e.touches[0].clientY),
        touchOptions,
    );
    for (const type of ['touchend', 'touchcancel']) {
        body.addEventListener(type, () => {
            touching = false;
            cancel();
        });
    }

    // Phones open a context menu mid-hold, which would interrupt the command.
    body.addEventListener('contextmenu', (e) => {
        if (touching && !e.target.closest('input')) e.preventDefault();
    });

    // Releasing after a hold also produces a click; do not let it press a button.
    body.addEventListener(
        'click',
        (e) => {
            if (!swallowClick) return;
            swallowClick = false;
            e.preventDefault();
            e.stopPropagation();
        },
        true,
    );
}
