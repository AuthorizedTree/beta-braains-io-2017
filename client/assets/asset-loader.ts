
/**
 * Shared browser asset loader.
 *
 * Images are loaded once and reused throughout
 * the game client.
 */

const imageCache = new Map<
    string,
    Promise<HTMLImageElement>
>();

export function loadImageAsset(
    path: string
): Promise<HTMLImageElement> {
    const url = new URL(
        path,
        document.baseURI
    ).href;

    const cached = imageCache.get(url);

    if (cached) {
        return cached;
    }

    const pending = new Promise<HTMLImageElement>(
        (resolve, reject) => {
            const image = new Image();

            image.onload = () => {
                if (
                    image.naturalWidth <= 0 ||
                    image.naturalHeight <= 0
                ) {
                    reject(
                        new Error(
                            `Invalid image: ${url}`
                        )
                    );

                    return;
                }

                resolve(image);
            };

            image.onerror = () => {
                reject(
                    new Error(
                        `Failed to load image: ${url}`
                    )
                );
            };

            image.src = url;
        }
    ).catch(error => {
        // Allow failed assets to be retried.
        imageCache.delete(url);

        throw error;
    });

    imageCache.set(url, pending);

    return pending;
}

export function clearImageCache(): void {
    imageCache.clear();
}
