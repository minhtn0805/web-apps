/*
 * Copyright (C) Ascensio System SIA, 2009-2026
 *
 * This program is a free software product. You can redistribute it and/or
 * modify it under the terms of the GNU Affero General Public License (AGPL)
 * version 3 as published by the Free Software Foundation, together with the
 * additional terms provided in the LICENSE file.
 *
 * This program is distributed WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. For
 * details, see the GNU AGPL at: https://www.gnu.org/licenses/agpl-3.0.html
 *
 * You can contact Ascensio System SIA by email at info@onlyoffice.com
 * or by postal mail at 20A-6 Ernesta Birznieka-Upisha Street, Riga,
 * LV-1050, Latvia, European Union.
 *
 * The interactive user interfaces in modified versions of the Program
 * are required to display Appropriate Legal Notices in accordance with
 * Section 5 of the GNU AGPL version 3.
 *
 * No trademark rights are granted under this License.
 *
 * All non-code elements of the Product, including illustrations,
 * icon sets, and technical writing content, are licensed under the
 * Creative Commons Attribution-ShareAlike 4.0 International License:
 * https://creativecommons.org/licenses/by-sa/4.0/legalcode
 *
 * This license applies only to such non-code elements and does not
 * modify or replace the licensing terms applicable to the Program's
 * source code, which remains licensed under the GNU Affero General
 * Public License v3.
 *
 * SPDX-License-Identifier: AGPL-3.0-only
/**
 *  GroupCaptions.js
 *
 *  Shows the name of every group of buttons at the bottom of the toolbar.
 *  Modification of the original ONLYOFFICE source, 2027-01-01.
 *
 *  A group gets its name from the list below. A group which is not in the list can
 *  set the name itself: <div class="group" data-group-caption="Finish">
 */
define([
    'common/main/lib/util/utils'
], function () {
    'use strict';

    // must be equal to @group-captions-height in app.less
    var HEIGHT = 12,
        GAP = 8, // the smallest distance between two names
        EDGE = 6, // the smallest distance to the edge of the toolbar
        settings = Common.Utils.InternalSettings;

    settings.set('toolbar-height-captions', HEIGHT);
    settings.set('toolbar-height-controls', settings.get('toolbar-height-controls') + HEIGHT);
    settings.set('toolbar-height-normal', settings.get('toolbar-height-normal') + HEIGHT);

    // tab: [[string id, selector of the buttons], ...]
    var groups = {
        home: [
            ['Clipboard', '#slot-btn-paste, #slot-btn-cut'],
            ['Font', '#slot-field-fontname'],
            ['Paragraph', '#slot-btn-markers'],
            ['Styles', '#slot-field-styles'],
            ['Editing', '#slot-btn-replace']
        ],
        ins: [
            ['Pages', '#slot-btn-blankpage'],
            ['Tables', '#slot-btn-instable'],
            ['Illustrations', '#slot-btn-insshape'],
            ['Links', '#slot-btn-bookmarks'],
            ['Comments', '.slot-comment'],
            ['HeaderFooter', '.slot-headerfooter'],
            ['Text', '#slot-btn-instext'],
            ['Symbols', '#slot-btn-inssymbol'],
            ['Controls', '#slot-btn-controls']
        ],
        draw: [
            ['DrawingTools', '#slot-btn-draw-select']
        ],
        design: [
            ['Formatting', '#slot-btn-colorschemas'],
            ['PageBackground', '#slot-btn-watermark']
        ],
        layout: [
            ['PageSetup', '#slot-btn-pagemargins'],
            ['Paragraph', '#slot-spin-ind-left, #slot-spin-space-before'],
            ['Arrange', '#slot-img-movefrwd']
        ],
        links: [
            ['Contents', '.btn-slot.btn-contents, #slot-btn-add-text'],
            ['Footnotes', '.slot-notes'],
            ['Captions', '#slot-btn-caption, #slot-btn-tof, #slot-btn-crossref']
        ],
        review: [
            ['Comments', '#slot-comment-remove'],
            ['Tracking', '#btn-review-on, #btn-review-view, #btn-change-accept'],
            ['Compare', '#slot-btn-compare'],
            ['Protect', '#slot-btn-add-password, #slot-btn-protect-doc']
        ],
        view: [
            ['Show', '#slot-chk-rulers, #slot-btn-navigation'],
            ['Zoom', '.slot-field-zoom, .slot-btn-ftp, #slot-btn-zoom-100'],
            ['Theme', '#slot-btn-interface-theme'],
            ['Panels', '#slot-chk-toolbar, #slot-chk-leftmenu'],
            ['Macros', '#slot-btn-macros, #slot-btn-macro-start']
        ],
        headerfooter: [
            ['HeaderFooter', '.slot-headerfooter'],
            ['Insert', '.slot-pagenumbers'],
            ['Position', '#slot-spin-header-top'],
            ['Options', '#slot-chk-diff-first, #slot-chk-sameas'],
            ['Close', '#slot-btn-close-tab']
        ]
    };

    DE.Views.GroupCaptions = function (toolbar) {
        var $controls = toolbar.$el.find('.box-controls'),
            $box = $('<div class="group-captions" aria-hidden="true"></div>').appendTo($controls),
            observer, frame;

        function getCaption(group, tab) {
            var caption = group.getAttribute('data-group-caption');
            if (caption) return caption;

            var item = _.find(groups[tab] || [], function (item) {
                return group.matches(item[1]) || group.querySelector(item[1]);
            });
            return item ? toolbar['textGroup' + item[0]] : undefined;
        }

        function update() {
            frame = undefined;
            var panel = $controls.find('.box-panels > .panel.active')[0],
                runs = [];
            if (panel && panel.offsetWidth) {
                var tab = panel.getAttribute('data-tab'),
                    left = $controls[0].getBoundingClientRect().left,
                    last;
                _.each(panel.children, function (el) {
                    if (!el.classList.contains('group')) return;

                    var rect = el.getBoundingClientRect();
                    if (!rect.width || $(el).css('visibility') === 'hidden') return;

                    var caption = getCaption(el, tab);
                    if (!caption) {
                        last = undefined;
                    } else if (last && last.caption === caption) {
                        last.right = Math.max(last.right, rect.right - left);
                        last.left = Math.min(last.left, rect.left - left);
                    } else {
                        runs.push(last = {caption: caption, left: rect.left - left + (parseFloat($(el).css('padding-left')) || 0), right: rect.right - left});
                    }
                });
            }
            runs.sort(function (a, b) { return a.left - b.left; }); // the order is reversed in RTL

            $box.empty().append(_.map(runs, function (run) {
                return $('<span></span>').text(run.caption);
            }));

            var spans = $box.children().toArray(),
                width = $box[0].offsetWidth;
            if (!place(spans, runs, width)) {
                // no room for the full names: cut the names which are wider than their groups
                _.each(spans, function (el, i) {
                    el.style.maxWidth = Math.max(0, runs[i].right - runs[i].left) + 'px';
                });
                place(spans, runs, width);
            }
        }

        // Puts every name under the center of its group. A name can be wider than its group,
        // the names which would overlap are moved apart by the smallest possible distance.
        function place(spans, runs, width) {
            var offset = 0,
                offsets = [],
                blocks = []; // names which touch each other and are moved together
            _.each(spans, function (el, i) {
                var elwidth = Math.ceil(el.getBoundingClientRect().width),
                    block = {pos: (runs[i].left + runs[i].right - elwidth) / 2 - offset, count: 1},
                    prev;
                offsets.push(offset);
                offset += elwidth + GAP;
                while ((prev = blocks[blocks.length - 1]) && prev.pos > block.pos) {
                    blocks.pop();
                    block.pos = (prev.pos * prev.count + block.pos * block.count) / (prev.count + block.count);
                    block.count += prev.count;
                }
                blocks.push(block);
            });

            var max = width - EDGE - (offset - GAP),
                i = 0;
            _.each(blocks, function (block) {
                var pos = Math.max(EDGE, Math.min(block.pos, max));
                for (var end = i + block.count; i < end; i++) {
                    spans[i].style.left = Math.round(pos + offsets[i]) + 'px';
                }
            });
            return max >= EDGE;
        }

        function requestUpdate() {
            !frame && (frame = requestAnimationFrame(update));
        }

        // the groups change their size when the window is resized, buttons are compacted or moved to the 'More' menu
        function observe() {
            observer.disconnect();
            $controls.find('.box-panels > .panel.active').each(function () {
                observer.observe(this);
                $(this).children('.group').each(function () { observer.observe(this); });
            });
            requestUpdate();
        }

        if (window.ResizeObserver) {
            observer = new ResizeObserver(requestUpdate);
            toolbar.on('tab:active', observe);
            Common.NotificationCenter.on('tab:resize', requestUpdate);
            observe();
        }
    };
});
