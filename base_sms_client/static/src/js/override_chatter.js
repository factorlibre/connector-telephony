odoo.define('mail.Chatter.sms', function (require) {
    "use strict";

    var chatter = require('mail.Chatter');
    var bus = require('bus.bus').bus;

    chatter.include({

        events: _.extend({}, chatter.prototype.events, {
            'click .o_chatter_button_send_sms': '_onSendSMS',
        }),

        start: function() {
            this._super.apply(this, arguments);
            bus.add_channel('wizard.mass.sms');
            bus.add_channel('sms.sms');
            bus.on('notification', this, this._onSmsBusNotification);
        },

        destroy: function () {
            bus.off('notification', this, this._onSmsBusNotification);
            this._super.apply(this, arguments);
        },

        /**
         * Reload the thread when an SMS notification is received.
         *
         * Only reacts to the SMS channels and reloads the thread field with
         * keepChanges, so unsaved edits on the record are preserved instead of
         * being discarded on every unrelated bus notification.
         *
         * @private
         * @param {Array} notifications
         */
        _onSmsBusNotification: function (notifications) {
            var isSms = _.some(notifications, function (notification) {
                var channel = notification[0];
                var name = _.isArray(channel) ? channel[1] : channel;
                return name === 'sms.sms' || name === 'wizard.mass.sms';
            });
            if (isSms && this.fields.thread) {
                this.trigger_up('reload', {
                    fieldNames: [this.fields.thread.name],
                    keepChanges: true,
                });
            }
        },

        /**
         * Performs the action to open the SMS window.
         *
         * @private
         */
        _onSendSMS: function () {
            var self = this
            this._rpc({
                model: 'wizard.mass.sms',
                method: 'redirect_to_sms_wizard',
                args: [[]],
                kwargs: {
                    'id':this.record.res_id,
                    'model':this.record.model,
                },
                context: this.record.getContext(),
            }).then(function (result) {
                self.do_action(result, {
                    additional_context: {
                        'active_ids': [self.record.res_id],
                        'active_id': [self.record.res_id],
                        'active_model': self.record.model,
                    },
                })
            });
        },
    });
});
