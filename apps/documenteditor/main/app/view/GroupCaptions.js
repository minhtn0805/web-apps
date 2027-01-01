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
            $box.empty().append(_.map(runs, function (run) {
                return $('<span></span>').text(run.caption).css('max-width', run.right - run.left + 16);
            }));
            // a name can be a little wider than its group
            var width = $box[0].offsetWidth;
            _.map($box.children(), function (el, i) {
                var left = (runs[i].left + runs[i].right - el.offsetWidth) / 2;
                return [el, Math.max(6, Math.min(left, width - el.offsetWidth - 6))];
            }).forEach(function (item) {
                item[0].style.left = item[1] + 'px';
            });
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
