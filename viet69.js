// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

const BASE_URL = "https://viet69.be";

function getManifest() {
    return JSON.stringify({
        "id": "viet69",
        "name": "Viet69",
        "version": "1.0.1",
        "baseUrl": BASE_URL,
        "iconUrl": "",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "playerType": "exoplayer",
        "layoutType": "HORIZONTAL"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'home', title: 'Phim Mới', type: 'Grid', path: '' },
        { slug: 'phim-sex-viet-moi', title: 'Phim sex Việt mới', type: 'Horizontal', path: '' },
        { slug: 'phim-sex-sinh-vien', title: 'Phim sex sinh viên', type: 'Horizontal', path: '' },
        { slug: 'teen', title: 'Teen', type: 'Horizontal', path: '' },
        { slug: 'check-hang', title: 'Check hàng', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Phim sex Việt mới', slug: 'phim-sex-viet-moi' },
        { name: 'Video của thành viên', slug: 'video-cua-thanh-vien' },
        { name: 'Phim sex sinh viên', slug: 'phim-sex-sinh-vien' },
        { name: 'Teen', slug: 'teen' },
        { name: 'Check hàng', slug: 'check-hang' },
        { name: 'Camera', slug: 'camera' },
        { name: 'BDSM', slug: 'bdsm' },
        { name: 'Máy bay bà già', slug: 'may-bay-ba-gia' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({});
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;

    if (!slug || slug === 'home') {
        return page > 1 ? BASE_URL + "/page/" + page + "/" : BASE_URL + "/";
    }

    var cleanSlug = slug.replace(/^\/+|\/+$/g, '');
    return page > 1
        ? BASE_URL + "/" + cleanSlug + "/page/" + page + "/"
        : BASE_URL + "/" + cleanSlug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var q = encodeURIComponent((keyword || "").trim());

    if (page > 1) {
        return BASE_URL + "/page/" + page + "/?s=" + q;
    }
    return BASE_URL + "/?s=" + q;
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    if (slug.charAt(0) !== '/') slug = '/' + slug;
    return BASE_URL + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// HELPERS
// =============================================================================

function stripTags(str) {
    return (str || "").replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function toAbsoluteUrl(rawUrl) {
    if (!rawUrl) return "";
    rawUrl = rawUrl.trim();
    if (rawUrl.indexOf("http") === 0) return rawUrl;
    if (rawUrl.indexOf("//") === 0) return "https:" + rawUrl;
    if (rawUrl.charAt(0) !== '/') return BASE_URL + "/" + rawUrl;
    return BASE_URL + rawUrl;
}

function extractPagination(html) {
    var currentPage = 1;
    var totalPages = 1;

    var curMatch = html.match(/<span[^>]*class=["'][^"']*page-numbers\s+current[^"']*["'][^>]*>(\d+)<\/span>/i)
        || html.match(/<a[^>]*class=["'][^"']*current[^"']*["'][^>]*>(\d+)<\/a>/i);
    if (curMatch) {
        currentPage = parseInt(curMatch[1], 10) || 1;
    }

    var pageRegex = /(?:class=["'][^"']*page-numbers[^"']*["'][^>]*>|\/page\/)(\d+)/gi;
    var pMatch;
    while ((pMatch = pageRegex.exec(html)) !== null) {
        var num = parseInt(pMatch[1], 10);
        if (!isNaN(num) && num > totalPages && num < 10000) {
            totalPages = num;
        }
    }

    if (currentPage > totalPages) totalPages = currentPage;
    return { currentPage: currentPage, totalPages: totalPages };
}

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html) {
    var items = [];
    var seenLinks = {};

    // Tìm các thẻ <article> hoặc khối chứa link bài viết + ảnh thumbnail
    var articleRegex = /<article\b[^>]*>([\s\S]*?)<\/article>/gi;
    var match;

    while ((match = articleRegex.exec(html)) !== null) {
        var block = match[1];

        var linkMatch = block.match(/href=["'](https?:\/\/[^"']*viet69\.be\/[^"'#?]+\/?|\/[^"'#?]+\/?)["']/i);
        var link = linkMatch ? toAbsoluteUrl(linkMatch[1]) : "";
        if (!link || seenLinks[link]) continue;

        var titleMatch = block.match(/<h[1-4][^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>[\s\S]*?<\/h[1-4]>/i)
            || block.match(/title=["']([^"']+)["']/i)
            || block.match(/alt=["']([^"']+)["']/i);
        var title = titleMatch ? stripTags(titleMatch[1]) : "";

        var thumbMatch = block.match(/data-lazy-src=["']([^"']+)["']/i)
            || block.match(/data-src=["']([^"']+)["']/i)
            || block.match(/data-original=["']([^"']+)["']/i)
            || block.match(/<img[^>]*\bsrc=["']([^"']+)["']/i);
        var thumb = thumbMatch ? toAbsoluteUrl(thumbMatch[1]) : "";

        if (thumb.indexOf("data:image") === 0) thumb = "";

        if (link && title) {
            seenLinks[link] = true;
            items.push({
                id: link,
                title: title,
                posterUrl: thumb,
                backdropUrl: thumb
            });
        }
    }

    // Fallback nếu trang không dùng thẻ <article>
    if (items.length === 0) {
        var anchorRegex = /<a[^>]+href=["'](https?:\/\/viet69\.be\/[a-z0-9-]+\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
        var aMatch;
        while ((aMatch = anchorRegex.exec(html)) !== null) {
            var aUrl = toAbsoluteUrl(aMatch[1]);
            if (seenLinks[aUrl] || aUrl.indexOf("/category/") !== -1 || aUrl.indexOf("/tag/") !== -1 || aUrl.indexOf("/page/") !== -1) {
                continue;
            }
            var aTitle = stripTags(aMatch[2]);
            if (!aTitle || aTitle.length < 4) continue;

            var imgInAnchor = aMatch[2].match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i);
            var aThumb = imgInAnchor ? toAbsoluteUrl(imgInAnchor[1]) : "";
            if (aThumb.indexOf("data:image") === 0) aThumb = "";

            seenLinks[aUrl] = true;
            items.push({
                id: aUrl,
                title: aTitle,
                posterUrl: aThumb,
                backdropUrl: aThumb
            });
        }
    }

    return JSON.stringify({
        items: items,
        pagination: extractPagination(html)
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = titleMatch ? stripTags(titleMatch[1]) : "";

        var ogImg = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var posterUrl = ogImg ? toAbsoluteUrl(ogImg[1]) : "";

        var canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
            || html.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i);
        var pageUrl = canonicalMatch ? canonicalMatch[1] : "";

        var tags = [];
        var tagRegex = /<a[^>]*rel=["'][^"']*tag[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
        var tMatch;
        while ((tMatch = tagRegex.exec(html)) !== null) {
            var tagText = stripTags(tMatch[1]);
            if (tagText) tags.push(tagText);
        }

        var servers = [];
        if (pageUrl) {
            servers.push({
                name: "Server #1",
                episodes: [{
                    id: pageUrl,
                    name: "Full",
                    slug: "full"
                }]
            });
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: "",
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            rating: 0,
            casts: "",
            director: "",
            country: "",
            category: tags.join(", "),
            status: "Full"
        });
    } catch (e) {
        return "null";
    }
}

// =============================================================================
// STREAM RESOLUTION
// =============================================================================

function parseDetailResponse(html, fetchedUrl) {
    try {
        // 1. Tìm link stream trực tiếp (.m3u8 / .mp4) trong HTML hoặc script
        var directStream = html.match(/(https?:\/\/[^\s"'<>\\]+?\.(?:m3u8|mp4)(?:[^\s"'<>\\]*)?)/i);
        if (directStream && directStream[1]) {
            var streamUrl = directStream[1].replace(/\\\//g, '/');
            var isHls = streamUrl.indexOf(".m3u8") !== -1;
            return JSON.stringify({
                url: streamUrl,
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
                headers: {
                    "Referer": fetchedUrl || (BASE_URL + "/")
                }
            });
        }

        // 2. Tìm iframe trình phát (bỏ qua các iframe quảng cáo phổ biến nếu có)
        var iframeRegex = /<iframe[^>]+src=["']([^"']+)["'][^>]*>/gi;
        var ifMatch;
        while ((ifMatch = iframeRegex.exec(html)) !== null) {
            var src = toAbsoluteUrl(ifMatch[1]);
            if (src && !/doubleclick|googlesyndication|adserver|histats|cnzz/i.test(src)) {
                return JSON.stringify({
                    url: src,
                    isEmbed: true,
                    headers: {
                        "Referer": fetchedUrl || (BASE_URL + "/")
                    }
                });
            }
        }

        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (error) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

function parseEmbedResponse(html, url) {
    try {
        var cleaned = (html || "").replace(/\\\//g, '/');

        var m3u8Match = cleaned.match(/(https?:\/\/[^\s"'\\<>]+?\.m3u8[^\s"'\\<>]*)/i);
        if (m3u8Match && m3u8Match[1]) {
            return JSON.stringify({
                url: m3u8Match[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: {
                    "Referer": url || (BASE_URL + "/")
                }
            });
        }

        var mp4Match = cleaned.match(/(https?:\/\/[^\s"'\\<>]+?\.mp4[^\s"'\\<>]*)/i);
        if (mp4Match && mp4Match[1]) {
            return JSON.stringify({
                url: mp4Match[1],
                isEmbed: false,
                mimeType: "video/mp4",
                headers: {
                    "Referer": url || (BASE_URL + "/")
                }
            });
        }

        var nestedIframe = cleaned.match(/<iframe[^>]+src=["']([^"']+)["']/i);
        if (nestedIframe && nestedIframe[1]) {
            return JSON.stringify({
                url: toAbsoluteUrl(nestedIframe[1]),
                isEmbed: true,
                headers: {
                    "Referer": url || (BASE_URL + "/")
                }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}
